# Missing Data Display Fix - Bugfix Design

## Overview

The We Bhuiyans family archive platform is not displaying data in the Activity Feed, Gallery, and Stories features due to missing database infrastructure. The fix requires a multi-layered approach:

1. **Execute RPC Functions**: Run the SQL migration file to create the `get_activity_feed()` RPC function in Supabase
2. **Seed Database**: Create and execute seed data scripts for `photos`, `photo_albums`, and `stories` tables
3. **Verify RLS Policies**: Ensure Row Level Security policies allow public SELECT operations for read-only endpoints
4. **Improve Error Logging**: Replace silent error handlers with detailed logging to surface issues
5. **Create Diagnostic Tools**: Build verification scripts to test database connectivity and data availability

This is a **data infrastructure bug** rather than a code logic bug. The application code is correct, but the database layer is incomplete.

## Glossary

- **Bug_Condition (C)**: The condition that triggers the bug - when API routes query missing RPC functions, empty tables, or are blocked by RLS policies
- **Property (P)**: The desired behavior - API routes successfully return data from populated tables with proper RLS configuration
- **Preservation**: Existing admin authentication, pagination logic, and Cloudinary image optimization that must remain unchanged
- **RPC Function**: Remote Procedure Call - a PostgreSQL function callable via Supabase client (e.g., `get_activity_feed()`)
- **RLS (Row Level Security)**: PostgreSQL security feature that restricts table access based on user authentication and policies
- **supabaseAdmin**: Server-side Supabase client using SERVICE_ROLE_KEY that bypasses RLS for admin operations
- **Seed Data**: Initial database records inserted for testing and demonstration purposes

## Bug Details

### Bug Condition

The bug manifests when API routes attempt to query database resources that either don't exist, are empty, or are blocked by security policies. The system fails at the database layer before application logic can execute.

**Formal Specification:**
```
FUNCTION isBugCondition(apiRequest)
  INPUT: apiRequest of type HTTPRequest
  OUTPUT: boolean
  
  RETURN (apiRequest.endpoint == '/api/feed' AND NOT rpcFunctionExists('get_activity_feed'))
         OR (apiRequest.endpoint == '/api/media/photos' AND tableIsEmpty('photos'))
         OR (apiRequest.endpoint == '/api/media/albums' AND tableIsEmpty('photo_albums'))
         OR (apiRequest.endpoint IN ['/api/feed', '/api/media/photos', '/api/media/albums'] 
             AND rlsPolicyBlocks(apiRequest.endpoint))
         OR (apiRequest.endpoint == '/api/stories' AND tableIsEmpty('stories'))
END FUNCTION
```

### Examples

**Example 1: Missing RPC Function**
- **Request**: `GET /api/feed?limit=20&offset=0`
- **Expected**: Returns array of activity items from last 90 days
- **Actual**: Supabase error: `function get_activity_feed(integer, integer) does not exist`
- **Root Cause**: SQL migration file `phase12-rpc-functions.sql` was never executed in Supabase

**Example 2: Empty Photos Table**
- **Request**: `GET /api/media/photos?limit=12`
- **Expected**: Returns array of 12 recent photos with metadata
- **Actual**: Returns empty array `[]`
- **Root Cause**: `photos` table exists but contains zero rows

**Example 3: RLS Policy Blocking Reads**
- **Request**: `GET /api/media/albums` (using supabaseAdmin client)
- **Expected**: Returns all photo albums with cover images
- **Actual**: Returns empty array despite albums existing in database
- **Root Cause**: RLS policy requires authentication even for public read operations, and policy is not properly configured for service role bypass

**Example 4: Silent Error Masking**
- **Request**: `GET /api/media/photos` (with any error condition)
- **Expected**: Error logged to console with details
- **Actual**: Frontend receives `[]` with no error indication
- **Root Cause**: `.catch(() => [])` in `frontend/app/media/page.tsx` suppresses all errors

## Expected Behavior

### Preservation Requirements

**Unchanged Behaviors:**
- Admin authentication and authorization for `/api/admin/*` routes must continue to require valid session tokens
- Pagination parameters (`limit` and `offset`) must continue to be respected in all API routes
- Cloudinary image loader with automatic format selection and quality optimization must remain unchanged
- The `supabaseAdmin` client must continue to use the SERVICE_ROLE_KEY and bypass RLS for server-side operations
- Navigation between pages (Activity Feed, Gallery, Family Tree) must continue to work correctly
- Photo metadata fields (id, public_id, secure_url, width, height, format, caption, tags, created_at) must remain in the same structure

**Scope:**
All inputs that do NOT involve the three affected features (Activity Feed, Gallery, Stories) should be completely unaffected by this fix. This includes:
- Family Tree functionality (`/family-tree`, `/api/people/*`)
- Admin member management (`/admin/members/*`, `/api/admin/members/*`)
- Platform member profiles and authentication
- Admin-only media upload functionality (`/admin/media/upload`)

## Hypothesized Root Cause

Based on the bug description and code analysis, the root causes are:

1. **Missing RPC Function Execution**: The SQL file `frontend/supabase-migrations/phase12-rpc-functions.sql` exists in the codebase but was never executed in the Supabase database. The `get_activity_feed()` function is referenced in `frontend/app/api/feed/route.ts` but doesn't exist in the database schema.

2. **Empty Database Tables**: The `photos`, `photo_albums`, and `stories` tables exist (schema is created) but contain no seed data. The application expects data to exist for demonstration and testing purposes.

3. **RLS Policy Misconfiguration**: Row Level Security policies may be:
   - Too restrictive (blocking public SELECT even with service role)
   - Not created at all (default deny)
   - Not properly configured to allow `supabaseAdmin` client bypass

4. **Silent Error Handling**: The frontend pages use `.catch(() => [])` which suppresses all errors, making it impossible to diagnose the actual failure:
   ```typescript
   // frontend/app/media/page.tsx
   const [albums, photos] = await Promise.all([
     getAlbums().catch(() => []),      // ❌ Silences errors
     getRecentPhotos().catch(() => []) // ❌ Silences errors
   ]);
   ```

5. **Missing Diagnostic Tools**: No verification scripts exist to test database connectivity, RPC function availability, or data presence before deployment.

## Correctness Properties

Property 1: Bug Condition - Database Infrastructure Completeness

_For any_ API request to `/api/feed`, `/api/media/photos`, or `/api/media/albums` where the database infrastructure is properly configured (RPC functions exist, tables contain data, RLS policies allow access), the API route SHALL successfully execute queries and return the expected data structure with HTTP 200 status.

**Validates: Requirements 2.1, 2.2, 2.3, 2.4, 2.5, 2.6**

Property 2: Preservation - Non-Affected Feature Behavior

_For any_ API request that is NOT to `/api/feed`, `/api/media/photos`, `/api/media/albums`, or `/api/stories`, the system SHALL produce exactly the same behavior as before the fix, preserving all existing functionality for Family Tree, Admin Member Management, and Platform Member features.

**Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7**

## Fix Implementation

### Changes Required

This fix requires database-level changes and improved error handling, not application code changes.

#### 1. Execute RPC Functions Migration

**File**: `frontend/supabase-migrations/phase12-rpc-functions.sql`

**Action**: Execute the existing SQL file in Supabase SQL Editor

**Specific Steps**:
1. Open Supabase Dashboard → SQL Editor
2. Create new query
3. Copy contents of `phase12-rpc-functions.sql`
4. Execute the query to create:
   - `get_descendants(member_id uuid)` - Recursive CTE for family tree
   - `get_activity_feed(lim int, off int)` - UNION query for activity feed
   - `unified_search(query text)` - Full-text search across tables

**Verification**: Run `SELECT * FROM get_activity_feed(5, 0);` in SQL Editor to confirm function exists

#### 2. Create and Execute Seed Data Scripts

**New File**: `frontend/supabase-migrations/seed-data.sql`

**Purpose**: Populate `photos`, `photo_albums`, and `stories` tables with sample data

**Specific Changes**:
1. **Photo Albums Seed Data**:
   - Create 3-5 sample albums (e.g., "Family Reunion 2023", "Wedding Photos", "Childhood Memories")
   - Include title, description, created_at timestamps

2. **Photos Seed Data**:
   - Create 15-20 sample photos with Cloudinary URLs
   - Link photos to albums via `album_id` foreign key
   - Include metadata: public_id, secure_url, width, height, format, caption, tags
   - Set `created_at` timestamps within last 90 days for activity feed visibility

3. **Stories Seed Data**:
   - Create 3-5 sample stories with titles, content, language
   - Set `published = true` for visibility
   - Include created_at and updated_at timestamps

**Example Structure**:
```sql
-- Insert photo albums
INSERT INTO photo_albums (id, title, description, cover_photo_id, created_at)
VALUES 
  (gen_random_uuid(), 'Family Reunion 2023', 'Annual family gathering', NULL, NOW() - INTERVAL '30 days'),
  (gen_random_uuid(), 'Wedding Photos', 'Beautiful ceremony', NULL, NOW() - INTERVAL '60 days');

-- Insert photos (using real Cloudinary URLs or placeholders)
INSERT INTO photos (id, public_id, secure_url, width, height, format, caption, tags, album_id, created_at)
VALUES
  (gen_random_uuid(), 'sample/photo1', 'https://res.cloudinary.com/...', 1920, 1080, 'jpg', 'Family gathering', ARRAY['family', 'reunion'], (SELECT id FROM photo_albums WHERE title = 'Family Reunion 2023'), NOW() - INTERVAL '25 days');
```

#### 3. Verify and Fix RLS Policies

**Files**: Create `frontend/supabase-migrations/rls-policies.sql`

**Purpose**: Ensure public SELECT access for read-only tables

**Specific Changes**:

1. **Enable RLS on tables** (if not already enabled):
   ```sql
   ALTER TABLE photos ENABLE ROW LEVEL SECURITY;
   ALTER TABLE photo_albums ENABLE ROW LEVEL SECURITY;
   ALTER TABLE stories ENABLE ROW LEVEL SECURITY;
   ```

2. **Create public SELECT policies**:
   ```sql
   -- Allow public read access to photos
   CREATE POLICY "Public read access for photos"
   ON photos FOR SELECT
   TO public
   USING (true);

   -- Allow public read access to photo albums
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

3. **Verify service role bypass**: Confirm that `supabaseAdmin` client (using SERVICE_ROLE_KEY) automatically bypasses RLS policies

**Note**: The `supabaseAdmin` client should bypass RLS by default. If issues persist, verify that `SUPABASE_SERVICE_ROLE_KEY` environment variable is correctly set.

#### 4. Improve Error Logging

**File**: `frontend/app/media/page.tsx`

**Current Code**:
```typescript
const [albums, photos] = await Promise.all([
  getAlbums().catch(() => []),
  getRecentPhotos().catch(() => [])
]);
```

**Improved Code**:
```typescript
const [albums, photos] = await Promise.all([
  getAlbums().catch((err) => {
    console.error('[media/page] Failed to fetch albums:', err);
    return [];
  }),
  getRecentPhotos().catch((err) => {
    console.error('[media/page] Failed to fetch photos:', err);
    return [];
  })
]);
```

**File**: `frontend/app/api/media/photos/route.ts` and `frontend/app/api/media/albums/route.ts`

**Current Code**:
```typescript
if (error) {
  console.error('[media/photos]', error.message);
  return serverError('Failed to load photos', error.message);
}
```

**Improved Code** (already adequate, but ensure error details are logged):
```typescript
if (error) {
  console.error('[media/photos] Supabase error:', {
    message: error.message,
    details: error.details,
    hint: error.hint,
    code: error.code
  });
  return serverError('Failed to load photos', error.message);
}
```

#### 5. Create Diagnostic Verification Script

**New File**: `frontend/scripts/verify-database.ts`

**Purpose**: Test database connectivity and data availability before deployment

**Specific Implementation**:
```typescript
import { supabaseAdmin } from '@/app/lib/supabaseServer';

async function verifyDatabase() {
  console.log('🔍 Verifying database infrastructure...\n');

  // Test 1: Check RPC function exists
  console.log('1. Testing get_activity_feed() RPC function...');
  const { data: feedData, error: feedError } = await supabaseAdmin.rpc('get_activity_feed', {
    lim: 5,
    off: 0
  });
  if (feedError) {
    console.error('❌ RPC function error:', feedError.message);
  } else {
    console.log(`✅ RPC function works. Returned ${feedData?.length || 0} activities`);
  }

  // Test 2: Check photos table
  console.log('\n2. Testing photos table...');
  const { data: photos, error: photosError } = await supabaseAdmin
    .from('photos')
    .select('id')
    .limit(1);
  if (photosError) {
    console.error('❌ Photos query error:', photosError.message);
  } else {
    console.log(`✅ Photos table accessible. Contains ${photos?.length || 0} records`);
  }

  // Test 3: Check photo_albums table
  console.log('\n3. Testing photo_albums table...');
  const { data: albums, error: albumsError } = await supabaseAdmin
    .from('photo_albums')
    .select('id')
    .limit(1);
  if (albumsError) {
    console.error('❌ Albums query error:', albumsError.message);
  } else {
    console.log(`✅ Albums table accessible. Contains ${albums?.length || 0} records`);
  }

  // Test 4: Check stories table
  console.log('\n4. Testing stories table...');
  const { data: stories, error: storiesError } = await supabaseAdmin
    .from('stories')
    .select('id')
    .where('published', true)
    .limit(1);
  if (storiesError) {
    console.error('❌ Stories query error:', storiesError.message);
  } else {
    console.log(`✅ Stories table accessible. Contains ${stories?.length || 0} published records`);
  }

  console.log('\n✨ Verification complete!');
}

verifyDatabase();
```

**Execution**: Run with `npx tsx frontend/scripts/verify-database.ts`

## Testing Strategy

### Validation Approach

The testing strategy follows a two-phase approach: first, verify the bug exists on the current (unfixed) database state, then verify the fix works correctly after applying database changes.

### Exploratory Bug Condition Checking

**Goal**: Surface counterexamples that demonstrate the bug BEFORE implementing the fix. Confirm or refute the root cause analysis.

**Test Plan**: Manually test API endpoints and check database state to observe failures and understand the root cause.

**Test Cases**:
1. **RPC Function Missing Test**: Call `/api/feed` endpoint and observe Supabase error about missing function (will fail on unfixed database)
2. **Empty Photos Table Test**: Query `photos` table directly in Supabase SQL Editor and observe zero rows (will fail on unfixed database)
3. **Empty Albums Table Test**: Query `photo_albums` table directly and observe zero rows (will fail on unfixed database)
4. **RLS Policy Test**: Attempt to query tables with and without service role key to identify policy issues (may fail on unfixed database)
5. **Silent Error Test**: Check browser console when visiting `/media` page and observe no error messages despite empty state (will fail on unfixed database)

**Expected Counterexamples**:
- API routes return empty arrays or error responses
- Supabase SQL Editor shows missing RPC functions when attempting to call them
- Tables exist but contain zero rows
- Browser console shows no error details due to `.catch(() => [])` handlers

### Fix Checking

**Goal**: Verify that for all inputs where the bug condition holds (API requests to affected endpoints), the fixed database infrastructure produces the expected behavior.

**Pseudocode:**
```
FOR ALL apiRequest WHERE isBugCondition(apiRequest) DO
  response := executeAPIRequest(apiRequest)
  ASSERT response.status == 200
  ASSERT response.data.length > 0
  ASSERT response.data matches expected schema
END FOR
```

**Manual Test Cases**:
1. **Activity Feed Test**: Visit `/activity` page and verify activity items are displayed
2. **Gallery Albums Test**: Visit `/media` page and verify albums are displayed with cover images
3. **Gallery Photos Test**: Verify recent photos grid is displayed on `/media` page
4. **API Response Test**: Call `/api/feed`, `/api/media/photos`, `/api/media/albums` directly and verify JSON responses
5. **Error Logging Test**: Temporarily break a query and verify detailed error appears in console

### Preservation Checking

**Goal**: Verify that for all inputs where the bug condition does NOT hold (non-affected features), the system produces the same result as before the fix.

**Pseudocode:**
```
FOR ALL apiRequest WHERE NOT isBugCondition(apiRequest) DO
  ASSERT behavior_after_fix(apiRequest) == behavior_before_fix(apiRequest)
END FOR
```

**Testing Approach**: Manual testing is appropriate for preservation checking because:
- The fix only affects database infrastructure, not application logic
- Non-affected features use different tables and API routes
- The scope of change is limited and well-defined

**Test Plan**: Manually test non-affected features after applying the fix to ensure they continue to work correctly.

**Test Cases**:
1. **Family Tree Preservation**: Visit `/family-tree` and verify family tree visualization works correctly
2. **Admin Members Preservation**: Visit `/admin/members` and verify member list and CRUD operations work
3. **Admin Authentication Preservation**: Verify admin routes still require authentication
4. **Pagination Preservation**: Test pagination on activity feed with `limit` and `offset` parameters
5. **Cloudinary Loader Preservation**: Verify images load with optimized formats and quality settings
6. **Navigation Preservation**: Test navigation between all pages to ensure routing works

### Unit Tests

- Test API route handlers with mocked Supabase client responses
- Test error handling in frontend pages with mocked fetch failures
- Test diagnostic script functions individually

### Property-Based Tests

Property-based testing is **not applicable** for this bugfix because:
- The bug is at the database infrastructure level, not application logic
- There are no complex input domains to generate test cases from
- The fix involves executing SQL scripts and verifying data presence
- Manual testing and diagnostic scripts are more appropriate

### Integration Tests

- Run diagnostic verification script (`verify-database.ts`) after applying each fix step
- Test complete user flows: visit Activity Feed → verify data displays → check console for errors
- Test complete user flows: visit Gallery → verify albums and photos display → check console for errors
- Test API endpoints directly with curl or Postman to verify responses
- Test with different user authentication states (authenticated admin, authenticated member, unauthenticated)
