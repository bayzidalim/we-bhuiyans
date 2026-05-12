# Implementation Plan

## Overview

This task list implements the database infrastructure fixes for the missing data display bug. The workflow follows the exploratory bugfix methodology: explore the bug through testing BEFORE fixing, preserve existing behavior, then implement and validate the fix.

---

## Tasks

- [x] 1. Write bug condition exploration test
  - **Property 1: Bug Condition** - Database Infrastructure Missing
  - **CRITICAL**: This test MUST FAIL on unfixed database - failure confirms the bug exists
  - **DO NOT attempt to fix the test or the database when it fails**
  - **NOTE**: This test encodes the expected behavior - it will validate the fix when it passes after implementation
  - **GOAL**: Surface counterexamples that demonstrate the database infrastructure is incomplete
  - **Scoped PBT Approach**: For this infrastructure bug, test concrete failing cases: missing RPC function, empty tables, RLS policy blocks
  - Test implementation details from Bug Condition in design:
    - Verify `/api/feed` fails when `get_activity_feed()` RPC function doesn't exist
    - Verify `/api/media/photos` returns empty array when `photos` table is empty
    - Verify `/api/media/albums` returns empty array when `photo_albums` table is empty
    - Verify RLS policies block queries if misconfigured
  - The test assertions should match the Expected Behavior Properties from design (requirements 2.1-2.7)
  - Run test on UNFIXED database (before executing SQL migrations and seed data)
  - **EXPECTED OUTCOME**: Test FAILS (this is correct - it proves the bug exists)
  - Document counterexamples found to understand root cause:
    - Which RPC functions are missing?
    - Which tables are empty?
    - Which RLS policies are blocking?
    - Are errors being silently suppressed?
  - Mark task complete when test is written, run, and failure is documented
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7_

- [x] 2. Write preservation property tests (BEFORE implementing fix)
  - **Property 2: Preservation** - Non-Affected Feature Behavior
  - **IMPORTANT**: Follow observation-first methodology
  - Observe behavior on UNFIXED database for non-buggy features:
    - Test Family Tree API routes (`/api/people/*`) work correctly
    - Test Admin Member Management routes (`/api/admin/members/*`) work correctly
    - Test admin authentication is required for admin routes
    - Test pagination parameters are respected in existing working routes
    - Test Cloudinary image loader optimization settings
    - Test navigation between pages works correctly
  - Write tests capturing observed behavior patterns from Preservation Requirements (requirements 3.1-3.7)
  - Manual testing is appropriate for preservation checking (see design document)
  - Run tests on UNFIXED database
  - **EXPECTED OUTCOME**: Tests PASS (this confirms baseline behavior to preserve)
  - Mark task complete when tests are written, run, and passing on unfixed database
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7_

- [ ] 3. Fix for missing database infrastructure

  - [x] 3.1 Execute RPC functions migration
    - Open Supabase Dashboard → SQL Editor
    - Create new query
    - Copy contents of `frontend/supabase-migrations/phase12-rpc-functions.sql`
    - Execute the query to create:
      - `get_descendants(member_id uuid)` - Recursive CTE for family tree
      - `get_activity_feed(lim int, off int)` - UNION query for activity feed
      - `unified_search(query text)` - Full-text search across tables
    - Verify by running: `SELECT * FROM get_activity_feed(5, 0);` in SQL Editor
    - _Bug_Condition: isBugCondition(apiRequest) where apiRequest.endpoint == '/api/feed' AND NOT rpcFunctionExists('get_activity_feed')_
    - _Expected_Behavior: RPC function exists and returns activity feed data (requirement 2.2)_
    - _Preservation: Admin authentication, pagination, and other features remain unchanged (requirements 3.1-3.7)_
    - _Requirements: 1.2, 2.2_

  - [-] 3.2 Create and execute seed data script
    - Create new file: `frontend/supabase-migrations/seed-data.sql`
    - Add photo albums seed data:
      - Create 3-5 sample albums (e.g., "Family Reunion 2023", "Wedding Photos", "Childhood Memories")
      - Include title, description, created_at timestamps
    - Add photos seed data:
      - Create 15-20 sample photos with Cloudinary URLs
      - Link photos to albums via `album_id` foreign key
      - Include metadata: public_id, secure_url, width, height, format, caption, tags
      - Set `created_at` timestamps within last 90 days for activity feed visibility
    - Add stories seed data:
      - Create 3-5 sample stories with titles, content, language
      - Set `published = true` for visibility
      - Include created_at and updated_at timestamps
    - Execute the seed data script in Supabase SQL Editor
    - Verify by querying: `SELECT COUNT(*) FROM photos;`, `SELECT COUNT(*) FROM photo_albums;`, `SELECT COUNT(*) FROM stories;`
    - _Bug_Condition: isBugCondition(apiRequest) where tableIsEmpty('photos') OR tableIsEmpty('photo_albums') OR tableIsEmpty('stories')_
    - _Expected_Behavior: Tables contain seed data for display (requirements 2.3, 2.4, 2.6)_
    - _Preservation: Existing data structure and schema remain unchanged (requirements 3.3, 3.4)_
    - _Requirements: 1.3, 1.4, 1.6, 2.3, 2.4, 2.6_

  - [ ] 3.3 Verify and fix RLS policies
    - Create new file: `frontend/supabase-migrations/rls-policies.sql`
    - Enable RLS on tables (if not already enabled):
      ```sql
      ALTER TABLE photos ENABLE ROW LEVEL SECURITY;
      ALTER TABLE photo_albums ENABLE ROW LEVEL SECURITY;
      ALTER TABLE stories ENABLE ROW LEVEL SECURITY;
      ```
    - Create public SELECT policies:
      ```sql
      -- Allow public read access to photos
      CREATE POLICY "Public read access for photos"
      ON photos FOR SELECT
      TO public
      USING (true);

      -- Allow public read access to photo_albums
      CREATE POLICY "Public read access for photo_albums"
      ON photo_albums FOR SELECT
      TO public
      USING (true);

      -- Allow public read access to published stories
      CREATE POLICY "Public read access for published stories"
      ON stories FOR SELECT
      TO public
      USING (published = true);
      ```
    - Execute the RLS policies script in Supabase SQL Editor
    - Verify service role bypass: Confirm `supabaseAdmin` client (using SERVICE_ROLE_KEY) automatically bypasses RLS policies
    - Test by querying tables with and without authentication
    - _Bug_Condition: isBugCondition(apiRequest) where rlsPolicyBlocks(apiRequest.endpoint)_
    - _Expected_Behavior: RLS policies allow public SELECT operations (requirement 2.5)_
    - _Preservation: Admin-only write operations remain restricted (requirements 3.5, 3.6)_
    - _Requirements: 1.5, 2.5, 3.5, 3.6_

  - [ ] 3.4 Improve error logging in frontend
    - Update `frontend/app/media/page.tsx`:
      - Replace `.catch(() => [])` with detailed error logging
      - Log error details: `console.error('[media/page] Failed to fetch albums:', err);`
    - Update `frontend/app/api/media/photos/route.ts`:
      - Ensure error logging includes: message, details, hint, code
      - Log: `console.error('[media/photos] Supabase error:', { message, details, hint, code });`
    - Update `frontend/app/api/media/albums/route.ts`:
      - Ensure error logging includes full error details
      - Log: `console.error('[media/albums] Supabase error:', { message, details, hint, code });`
    - Test by temporarily breaking a query and verifying detailed error appears in console
    - _Bug_Condition: isBugCondition(apiRequest) where errors are silently suppressed_
    - _Expected_Behavior: Detailed error messages logged to console (requirement 2.7)_
    - _Preservation: Graceful error handling with empty arrays still works (requirement 2.7)_
    - _Requirements: 1.7, 2.7_

  - [ ] 3.5 Create diagnostic verification script
    - Create new file: `frontend/scripts/verify-database.ts`
    - Implement verification tests:
      - Test 1: Check `get_activity_feed()` RPC function exists and returns data
      - Test 2: Check `photos` table is accessible and contains records
      - Test 3: Check `photo_albums` table is accessible and contains records
      - Test 4: Check `stories` table is accessible and contains published records
    - Add detailed console output for each test (✅ success, ❌ failure)
    - Execute script with: `npx tsx frontend/scripts/verify-database.ts`
    - Verify all tests pass after applying fixes
    - _Bug_Condition: No diagnostic tools exist to verify database state_
    - _Expected_Behavior: Diagnostic script confirms database infrastructure is complete_
    - _Preservation: No impact on existing functionality_
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.6_

  - [ ] 3.6 Verify bug condition exploration test now passes
    - **Property 1: Expected Behavior** - Database Infrastructure Complete
    - **IMPORTANT**: Re-run the SAME test from task 1 - do NOT write a new test
    - The test from task 1 encodes the expected behavior
    - When this test passes, it confirms the expected behavior is satisfied
    - Run bug condition exploration test from step 1
    - **EXPECTED OUTCOME**: Test PASSES (confirms bug is fixed)
    - Verify:
      - `/api/feed` successfully calls `get_activity_feed()` and returns activity data
      - `/api/media/photos` returns array of photos with metadata
      - `/api/media/albums` returns array of albums with cover images
      - RLS policies allow public SELECT operations
      - Errors are logged with detailed information
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7_

  - [ ] 3.7 Verify preservation tests still pass
    - **Property 2: Preservation** - Non-Affected Feature Behavior
    - **IMPORTANT**: Re-run the SAME tests from task 2 - do NOT write new tests
    - Run preservation tests from step 2
    - **EXPECTED OUTCOME**: Tests PASS (confirms no regressions)
    - Verify:
      - Family Tree functionality works correctly
      - Admin Member Management works correctly
      - Admin authentication is still required
      - Pagination parameters are still respected
      - Cloudinary image loader optimization still works
      - Navigation between pages still works
    - Confirm all tests still pass after fix (no regressions)
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7_

- [ ] 4. Checkpoint - Ensure all tests pass and features work
  - Run diagnostic verification script: `npx tsx frontend/scripts/verify-database.ts`
  - Manually test Activity Feed page (`/activity`) - verify activity items display
  - Manually test Gallery page (`/media`) - verify albums and photos display
  - Manually test Stories feature - verify published stories display
  - Manually test Family Tree page (`/family-tree`) - verify no regressions
  - Manually test Admin Member Management (`/admin/members`) - verify no regressions
  - Check browser console for any errors or warnings
  - Ensure all tests pass, ask the user if questions arise

---

## Notes

- This is a **database infrastructure bug**, not a code logic bug
- The application code is correct; the database layer is incomplete
- Manual testing is appropriate for this fix (see design document)
- Property-based testing is not applicable for infrastructure bugs
- The fix requires executing SQL scripts in Supabase Dashboard
- Verification script provides automated checks for database state
