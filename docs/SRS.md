# Software Requirements Specification: We Bhuiyans

Version: 1.0  
Date: 2026-05-10  
Status: Draft for stakeholder review

## 1. Introduction

### 1.1 Purpose

This Software Requirements Specification defines the functional, non-functional, data, security, and interface requirements for We Bhuiyans, a private long-term family archive and social platform for preserving the Bhuiyan family lineage, relationships, media, stories, and memories across generations.

This document is intended for product stakeholders, developers, maintainers, testers, administrators, and future family members who may inherit responsibility for the platform.

### 1.2 Product Vision

We Bhuiyans shall provide a durable, simple, family-controlled archive that can remain useful for 10 or more years. The platform shall prioritize correctness, privacy, maintainability, and graceful handling of incomplete historical data over automation or speculative inference.

### 1.3 Scope

The system includes:

- Public read-only family tree visualization.
- Public read-only media gallery.
- Unified search across tree people, platform members, stories, and photos.
- Supabase Auth-based sign-in for family/social members.
- Social member profiles, posts, comments, reactions, and activity feed.
- Admin dashboard for managing family tree records, social members, media, stories, notifications, and publishing workflows.
- Server-side API routes implemented in Next.js App Router.
- Supabase PostgreSQL as the system of record for relational data.
- Cloudinary as the storage and delivery system for images.

The system does not include:

- Automated relationship inference.
- Direct non-admin media uploads.
- Public write access.
- Financial transactions.
- Medical, legal, or government identity verification.

### 1.4 Definitions

| Term | Definition |
| --- | --- |
| Visitor | Any unauthenticated user viewing public archive content. |
| Platform Member | A signed-in social user represented by a `platform_members` row. |
| Tree Person | A genealogical person represented by the static family tree JSON or a `family_members` row in admin data. Tree people are not linked to platform members in the public tree. |
| Admin | A platform member with `role = admin` or `is_admin = true`. |
| Family Tree | The visual lineage graph rendered on the public `/family-tree` page. |
| Story | A curated family narrative or article. |
| Media | Photo metadata stored in Supabase and image binaries stored in Cloudinary. |
| Publish | The process by which admin-approved tree data becomes available to public viewers. |

### 1.5 References

- Root README: `/README.md`
- Frontend README: `/frontend/README.md`
- Serverless migration plan: `/implementation_plan.md`
- Unified search design: `/UNIFIED_SEARCH.md`
- Knowledge graph report: `/graphify-out/GRAPH_REPORT.md`

## 2. Overall Description

### 2.1 Product Perspective

We Bhuiyans is a web application built with Next.js, Supabase, and Cloudinary. It uses a public read-only surface for visitors and authenticated/admin surfaces for controlled family data management. The platform is designed around a strict editorial model: administrators are the authority for historical and archive data.

### 2.2 Product Goals

The system shall:

- Preserve family lineage and memory across multiple generations.
- Keep public archive browsing fast and simple.
- Support incomplete or uncertain historical data without forcing false precision.
- Allow administrators to curate data safely.
- Separate family tree records from login/social identities.
- Avoid exposing private credentials or administrative capabilities to the browser.
- Remain portable by keeping relational metadata in Supabase and binary images in Cloudinary.

### 2.3 User Classes

| User Class | Description | Primary Needs |
| --- | --- | --- |
| Visitor | Unauthenticated public viewer. | Browse tree, gallery, stories, and search public content. |
| Family Member | Authenticated user with an approved or active platform profile. | View family-only social content, profile pages, feed, comments, and reactions. |
| Admin | Trusted curator/maintainer. | Manage tree people, platform members, stories, media, notifications, and publishing. |
| Future Maintainer | Developer or technical family member. | Understand, deploy, repair, and extend the system. |

### 2.4 Operating Environment

The application shall operate in modern evergreen browsers on desktop and mobile devices. The frontend and API routes are intended to run on Vercel. Data services are Supabase PostgreSQL and Supabase Auth. Media storage and delivery use Cloudinary.

### 2.5 Constraints

- The service role key must never be exposed through a `NEXT_PUBLIC_*` variable or client bundle.
- Admin-only operations must be performed through server-side API routes.
- Public pages must not require admin credentials.
- Tree data must tolerate missing birth years, death years, gender, spouse relationships, and parent relationships.
- The system must preserve user-made data and must not auto-rewrite family relationships.

### 2.6 Assumptions

- Administrators are trusted to verify and enter family records.
- Family tree changes are relatively infrequent compared with public reads.
- Photos may contain family-sensitive content; upload and deletion are admin-only.
- Supabase and Cloudinary accounts are maintained by the project owner.

## 3. System Features and Functional Requirements

### 3.1 Public Home and Navigation

FR-001: The system shall provide a public homepage describing or presenting the family archive.  
FR-002: The system shall provide navigation to the family tree, media gallery, stories, search, authentication, and admin areas where appropriate.  
FR-003: The system shall show authenticated user state in the header when a valid Supabase session exists.  
FR-004: The system shall allow users to sign out from authenticated UI surfaces.

### 3.2 Authentication and Session Management

FR-005: The system shall use Supabase Auth for user authentication.  
FR-006: The frontend shall recover an existing Supabase session when the application loads.  
FR-007: The system shall expose `GET /api/auth/me` to return the authenticated platform member profile.  
FR-008: The system shall auto-create a platform member profile only when one does not already exist for an authenticated user.  
FR-009: The system shall not overwrite an existing platform member's role, admin flag, or status during session/profile bootstrap.  
FR-010: Protected API requests shall require an `Authorization: Bearer <token>` header.  
FR-011: Invalid or expired credentials shall return `401 Unauthorized`.  
FR-012: Admin-only API requests from authenticated non-admin users shall return `403 Forbidden`.

### 3.3 Roles and Authorization

FR-013: The system shall support at minimum Public, Platform Member, and Admin access levels.  
FR-014: Admin authorization shall be granted when a platform member has `role = admin` or `is_admin = true`.  
FR-015: Public users shall only have read access to intentionally public routes and content.  
FR-016: Platform members shall access authenticated social/profile/feed features according to profile visibility rules.  
FR-017: Only admins shall create, update, or delete tree people, marriages, platform member records, media metadata, albums, stories, notifications, posts by admin route, and comments by admin route.

### 3.4 Family Tree Public View

FR-018: The system shall provide a public `/family-tree` route.  
FR-019: The family tree shall render as an interactive HTML5 canvas.  
FR-020: The family tree shall support panning and zooming on desktop and touch devices.  
FR-021: The family tree shall display tree people as nodes with names and available life details.  
FR-022: The family tree shall render parent-child and spouse relationships.  
FR-023: The family tree shall support missing dates and incomplete relationship data without crashing.  
FR-024: The family tree shall provide search/autocomplete for visible tree people.  
FR-025: Selecting a search result shall pan/zoom to the selected person.  
FR-026: Selecting a node shall show a detail modal or mobile bottom sheet.  
FR-027: The node detail view shall show available spouse, parent, and child relationships.  
FR-028: The public family tree shall load only the static JSON file at `frontend/public/data/familyTree.json` served as `/data/familyTree.json`.  
FR-029: Public family tree nodes shall not link to or depend on platform/social member records or profile pages.  
FR-030: The user shall be able to toggle generation labels.  
FR-031: The user shall be able to collapse or expand generations where supported.  
FR-032: The user shall be able to focus on a selected person's direct ancestors and descendants where supported.  
FR-033: The user shall be able to export the tree to PNG.  
FR-034: The user shall be able to export the tree to PDF.

### 3.5 Family Tree Admin Management

FR-035: Admins shall view a list of tree people.  
FR-036: Admins shall create a tree person with at least a full name.  
FR-037: Admins shall edit a tree person's name, gender, birth year, death year, father, and mother where supported.  
FR-038: Admins shall delete a tree person where business rules permit.  
FR-039: Admins shall manage parent relationships.  
FR-040: Admins shall manage marriage/spouse relationships.  
FR-041: The system shall prevent obviously invalid relationship states where validation exists, including circular ancestry and self-references.  
FR-042: The admin interface shall never auto-infer family relationships as authoritative facts.

### 3.6 Static Tree Data

FR-043: The static tree JSON shall use the `members` array shape with `id`, `name`, `gender`, `spouseIds`, `childrenIds`, and `status` fields.  
FR-044: Updates to the public tree shall be made by editing `frontend/public/data/familyTree.json` and redeploying the frontend.  
FR-045: The public tree shall not fetch `/api/family-tree` or any admin API as a fallback source.  
FR-046: The static-tree model shall preserve public read performance and availability when backend services are unavailable.

### 3.7 Media Gallery Public View

FR-047: The system shall provide a public `/media` gallery route.  
FR-048: The public gallery shall show photo albums and recent photos.  
FR-049: The public gallery shall not require a bearer token for read-only media browsing.  
FR-050: The system shall provide a public `/media/albums/[id]` route.  
FR-051: Album detail pages shall show album metadata and photos in that album.  
FR-052: Photos shall be displayed responsively.  
FR-053: Photos shall use Cloudinary-optimized delivery where supported.  
FR-054: The gallery shall provide a lightbox with next, previous, and close interactions.  
FR-055: The gallery shall handle missing captions, empty albums, and albums without cover images gracefully.

### 3.8 Media Admin Management

FR-056: Admins shall view all uploaded photos and albums.  
FR-057: Admins shall create albums.  
FR-058: Admins shall upload photos through a signed Cloudinary upload workflow.  
FR-059: The server shall generate Cloudinary upload signatures only for authenticated admins.  
FR-060: After Cloudinary upload, the system shall save photo metadata to Supabase.  
FR-061: Admins shall associate photos with albums.  
FR-062: Admins shall update photo metadata where supported.  
FR-063: Admins shall delete photos and albums where supported.  
FR-064: Media upload shall create admin notifications where implemented.

### 3.9 Stories

FR-065: The system shall provide public story listing and story detail pages.  
FR-066: Public story lists shall only show stories intended for public display.  
FR-067: Admins shall create, update, and delete stories.  
FR-068: Stories shall support title, content, language, creation time, and update time.  
FR-069: Stories may support attached images.  
FR-070: Story creation or submission shall create admin notifications where implemented.

### 3.10 Unified Search

FR-071: The system shall provide a public unified search endpoint at `GET /api/search?q=<term>`.  
FR-072: Empty search queries shall return empty result groups.  
FR-073: Search shall include family tree people, platform/social members, stories, and photos where data exists.  
FR-074: Search shall use PostgreSQL full-text search where available.  
FR-075: Search shall support language-agnostic tokenization suitable for English, Bangla, and mixed text.  
FR-076: Search results shall be grouped by content type.  
FR-077: Search results shall be limited to prevent excessive response sizes.  
FR-078: Search shall not expose unpublished or private content beyond its visibility rules.

### 3.11 Platform Member Profiles

FR-079: The system shall support platform member profiles separate from tree person records.  
FR-080: Platform/social members shall not be linked to public family-tree nodes or used as the public tree data source.  
FR-081: Profiles shall include full name, email, role, status, admin flag, optional avatar, optional cover image, optional bio, and visibility where supported.  
FR-082: Profile visibility shall support at least public and family-only modes.  
FR-083: Family-only profiles shall require authentication to view.  
FR-084: Admins shall create, update, approve, reject, or delete platform members where supported.  
FR-085: Admins shall manage a platform member's social profile where supported.

### 3.12 Social Timeline, Posts, Comments, and Reactions

FR-086: Platform members or admins shall view member timeline posts according to visibility rules.  
FR-087: Admins shall create posts for platform members through admin routes where supported.  
FR-088: Posts shall support text content, media URLs, post type, and creation metadata.  
FR-089: Users shall view post comments.  
FR-090: Users shall add post comments where permitted.  
FR-091: Admins shall delete comments.  
FR-092: Authenticated users shall react to posts with supported reaction types.  
FR-093: The system shall aggregate or return reaction counts where supported.

### 3.13 Activity Feed

FR-094: Authenticated users with a platform profile shall access an activity feed.  
FR-095: The activity feed shall aggregate recent tree people, platform members, posts, and media uploads where supported.  
FR-096: Feed results shall support limit and offset pagination.  
FR-097: Feed queries shall use a server-side Supabase RPC or equivalent database function where needed.

### 3.14 Notifications

FR-098: Admins shall view admin notifications.  
FR-099: Notifications shall include type, title, message, metadata, read state, and creation time.  
FR-100: Admins shall mark individual notifications as read.  
FR-101: Admins shall mark all notifications as read.  
FR-102: The system shall create notifications for guest signup, story submission, and media upload workflows where implemented.

### 3.15 Admin Dashboard

FR-103: The admin dashboard shall show high-level system counts such as tree people and platform members.  
FR-104: The admin dashboard shall show system status where implemented.  
FR-105: The admin dashboard shall expose the tree publish action.  
FR-106: The admin dashboard shall show recent admin notifications.  
FR-107: Admin pages shall be protected by authentication and admin authorization.

### 3.16 API Error Handling

FR-108: API routes shall return JSON errors with meaningful `error` messages.  
FR-109: Server-side database failures shall return `500 Internal Server Error` without leaking secrets.  
FR-110: Missing records shall return `404 Not Found`.  
FR-111: Bad input shall return `400 Bad Request`.  
FR-112: The frontend shall show user-readable error messages for failed loads and failed saves.

## 4. External Interface Requirements

### 4.1 User Interface Requirements

UI-001: The application shall be responsive across mobile, tablet, and desktop viewports.  
UI-002: Public browsing surfaces shall be simple and calm, emphasizing content rather than administrative controls.  
UI-003: Admin surfaces shall prioritize clarity, scanability, and efficient repeated work.  
UI-004: Interactive controls shall provide loading and error states.  
UI-005: Destructive admin actions shall require explicit confirmation where appropriate.  
UI-006: Text shall remain readable and non-overlapping across supported screen sizes.  
UI-007: Canvas interactions shall remain usable on touch devices.

### 4.2 API Interface Requirements

The system shall expose same-origin API routes under `/api`.

Representative route groups:

- `/api/auth`, `/api/auth/me`
- `/api/search`
- `/api/media/albums`, `/api/media/albums/[id]`, `/api/media/photos`
- `/api/stories`, `/api/stories/[id]`, `/api/stories/[id]/images`
- `/api/profile/[memberId]`, `/api/profile/[memberId]/posts`
- `/api/posts/[postId]/comments`, `/api/posts/[postId]/react`
- `/api/feed`
- `/api/people/[id]`, `/api/people/[id]/parents`, `/api/people/[id]/children`, `/api/people/[id]/spouses`, `/api/people/[id]/tree`
- `/api/admin/*`

API-001: Public GET routes shall be callable without credentials when the content is intentionally public.  
API-002: Protected routes shall require bearer auth.  
API-003: Admin routes shall require bearer auth plus admin authorization.  
API-004: API responses shall be JSON unless they represent a static asset handled by Next.js.  
API-005: API routes shall use the server-side Supabase client with `SUPABASE_SERVICE_ROLE_KEY`.

### 4.3 Database Interface Requirements

DB-001: Supabase PostgreSQL shall store relational metadata and application state.  
DB-002: Core tables shall include or map to `family_members`, `marriages`, `platform_members`, `member_profiles`, `member_posts`, `post_comments`, `post_reactions`, `photo_albums`, `photos`, `stories`, `story_images`, and `notifications`.  
DB-003: Full-text search shall use indexed `search_vector` columns or equivalent functions.  
DB-004: Recursive tree and activity feed queries may be implemented through Supabase RPC functions.  
DB-005: Server-side API routes shall validate database errors and convert them into appropriate HTTP responses.

### 4.4 Cloudinary Interface Requirements

CL-001: Image binaries shall be stored in Cloudinary.  
CL-002: Image metadata shall be stored in Supabase.  
CL-003: Admin uploads shall use server-generated signed upload parameters.  
CL-004: The browser shall upload directly to Cloudinary using the signed request.  
CL-005: Cloudinary URLs shall be transformed for responsive delivery where supported.

## 5. Data Requirements

### 5.1 Family Member Data

The system shall store:

- Unique ID.
- Full name.
- Optional gender.
- Optional birth year.
- Optional death year.
- Optional father ID.
- Optional mother ID.
- Optional linked user/platform ID where supported.
- Created by.
- Created at.

### 5.2 Marriage Data

The system shall store:

- Unique ID.
- Husband ID or spouse A equivalent.
- Wife ID or spouse B equivalent.
- Optional marriage year.

### 5.3 Platform Member Data

The system shall store:

- Unique ID.
- Supabase auth user ID.
- Full name.
- Email.
- Role.
- Status.
- Admin flag.
- Optional claimed tree person ID.
- Creation and update timestamps.

### 5.4 Media Data

The system shall store:

- Photo ID.
- Cloudinary public ID.
- Secure URL.
- Width and height.
- Format.
- Optional caption.
- Optional tags.
- Optional album ID.
- Uploaded by.
- Created at.

### 5.5 Story Data

The system shall store:

- Story ID.
- Title.
- Content.
- Language.
- Published state where supported.
- Created and updated timestamps.
- Optional story images.

### 5.6 Notification Data

The system shall store:

- Notification ID.
- Type.
- Title.
- Message.
- Optional metadata.
- Read state.
- Created at.

## 6. Non-Functional Requirements

### 6.1 Performance

NFR-001: Public pages should load within 3 seconds on typical broadband connections.  
NFR-002: Family tree pan/zoom interactions should target smooth frame rendering on modern devices.  
NFR-003: Search queries should normally complete in under 500 ms from the API under expected dataset sizes.  
NFR-004: Media images should use lazy loading and responsive sizing where possible.  
NFR-005: API list endpoints should support pagination or bounded result limits where datasets may grow.

### 6.2 Reliability and Availability

NFR-006: Public archive browsing should degrade gracefully when dynamic APIs fail.  
NFR-007: The system shall not crash on missing optional family data.  
NFR-008: Server-side routes shall fail closed for protected operations.  
NFR-009: The public family tree should remain available through its approved public data source even if admin APIs are unavailable, where the static-public-tree model is used.

### 6.3 Security

NFR-010: `SUPABASE_SERVICE_ROLE_KEY` shall only be used on the server.  
NFR-011: No service role key, Cloudinary secret, or private credential shall be exposed in client code.  
NFR-012: Admin operations shall be protected by server-side authorization checks.  
NFR-013: Public APIs shall expose only intentionally public read data.  
NFR-014: Authentication tokens shall be sent only through HTTPS in production.  
NFR-015: Error messages shall not reveal secrets or private infrastructure details.  
NFR-016: Destructive actions should be audited through created/updated/deleted metadata where feasible.

### 6.4 Privacy

NFR-017: Family-only profiles and timelines shall require authentication.  
NFR-018: Admins shall control what content becomes public.  
NFR-019: The system shall avoid speculative relationship inference that could misrepresent family history.  
NFR-020: Public photo access shall be limited to media intentionally stored and exposed through public gallery routes.

### 6.5 Maintainability

NFR-021: The codebase shall prefer simple server-side API route handlers over hidden infrastructure dependencies.  
NFR-022: Data contracts should be documented and stable.  
NFR-023: Future maintainers should be able to deploy using documented environment variables.  
NFR-024: The project should keep architecture documentation current when major route, data, or publishing behavior changes.  
NFR-025: Code changes should be verified with a production build before release.

### 6.6 Portability

NFR-026: Image metadata shall remain in Supabase so images can be migrated away from Cloudinary if needed.  
NFR-027: Family tree data shall be exportable to JSON.  
NFR-028: The system shall avoid unnecessary vendor lock-in beyond chosen managed services.

### 6.7 Accessibility

NFR-029: Navigation and search should be keyboard usable.  
NFR-030: Modal and lightbox controls should provide clear close behavior.  
NFR-031: Important images shall include meaningful alt text where known.  
NFR-032: Color shall not be the only means of communicating critical state where practical.

## 7. Business Rules

BR-001: Admin-entered data is authoritative.  
BR-002: Missing historical data is acceptable and shall not be fabricated.  
BR-003: Relationship data shall be edited deliberately by admins.  
BR-004: Non-admin users shall not upload archive media directly.  
BR-005: Deletion of media may be permanent and should be treated as destructive.  
BR-006: Public users may browse public content but may not mutate archive data.  
BR-007: A tree person and platform member are distinct concepts and must not be treated as the same ID space.

## 8. Acceptance Criteria

### 8.1 Public Visitor Flow

AC-001: A visitor can open the homepage without signing in.  
AC-002: A visitor can open `/family-tree` and interact with the tree.  
AC-003: A visitor can search for public archive content.  
AC-004: A visitor can open `/media` and see albums or an empty state without authentication.  
AC-005: A visitor can open a public album detail page without authentication.

### 8.2 Authentication Flow

AC-006: A signed-in user with a valid session can call `/api/auth/me`.  
AC-007: Existing admin profiles are not demoted during `/api/auth/me`, `/api/feed`, or admin route access.  
AC-008: An unauthenticated request to a protected route receives `401`.  
AC-009: An authenticated non-admin request to an admin route receives `403`.

### 8.3 Admin Flow

AC-010: An admin can view dashboard counts.  
AC-011: An admin can create and edit a tree person.  
AC-012: An admin can upload a photo using signed Cloudinary upload.  
AC-013: An admin can create an album.  
AC-014: An admin can publish/export tree data.  
AC-015: Admin notifications can be marked read.

### 8.4 Search Flow

AC-016: Empty search returns empty groups.  
AC-017: Search for an existing tree person returns that person.  
AC-018: Search for story text returns published matching stories.  
AC-019: Search does not expose unpublished stories.

## 9. Traceability Matrix

| Goal | Requirement Areas |
| --- | --- |
| Preserve family lineage | FR-018 to FR-046, DB-001 to DB-005 |
| Preserve memories and photos | FR-047 to FR-064, CL-001 to CL-005 |
| Keep admin as authority | FR-033 to FR-046, FR-103 to FR-107, BR-001 to BR-004 |
| Support public browsing | FR-001 to FR-004, FR-018 to FR-032, FR-047 to FR-055, FR-071 to FR-078 |
| Protect private/admin data | FR-005 to FR-017, NFR-010 to NFR-020 |
| Support future maintainers | NFR-021 to NFR-028 |
| Handle incomplete historical data | FR-023, BR-002, BR-003 |

## 10. Open Issues and Future Enhancements

OI-001: Define an archival review process for future edits to `frontend/public/data/familyTree.json`.  
OI-002: Define lifecycle rules for platform member approval statuses.  
OI-003: Define whether non-admin family members may ever submit stories or media for admin review.  
OI-004: Define audit log requirements for admin edits and deletes.  
OI-005: Define backup and disaster recovery procedures for Supabase and Cloudinary.  
OI-006: Define data retention rules for rejected platform members, deleted comments, and deleted media.  
OI-007: Consider future face recognition, OCR, document archives, and advanced search filters only after core archive reliability is stable.

## 11. Release Readiness Checklist

- Production build passes.
- Required Vercel environment variables are configured:
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  - `SUPABASE_SERVICE_ROLE_KEY`
  - `CLOUDINARY_URL` if upload signing is deployed.
- Supabase RPC functions exist for recursive tree, activity feed, and unified search where required.
- Public media endpoints return data without authentication.
- Admin endpoints reject unauthenticated and non-admin users.
- Existing admin profile is not overwritten during login/profile bootstrap.
- Public pages have tested empty states.
- Gallery images load from Cloudinary.
- Search returns bounded results.
- Documentation matches the deployed architecture.
