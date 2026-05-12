# Bugfix Requirements Document

## Introduction

The We Bhuiyans family archive platform is not displaying any data in three critical features: the Activity Feed (`/activity`), the Gallery (`/media`), and Stories. Users see empty states or no content when accessing these pages, preventing them from viewing family updates, photos, albums, and stories. This bug affects the core functionality of the platform and prevents users from accessing the family archive content.

The issue stems from the database layer where Supabase RPC functions defined in the migration files have not been executed in the actual database, causing API routes to fail when attempting to call these functions. Additionally, the database tables may be empty (no seed data), and Row Level Security (RLS) policies may be blocking legitimate read operations.

## Bug Analysis

### Current Behavior (Defect)

1.1 WHEN a user visits the Activity Feed page (`/activity`) THEN the system displays an empty state with "The board is empty" message even when activity data should exist

1.2 WHEN the Activity Feed API route (`/api/feed`) attempts to call the `get_activity_feed()` RPC function THEN the system returns an error because the RPC function does not exist in the database

1.3 WHEN a user visits the Gallery page (`/media`) THEN the system displays no albums and no photos even when media content should exist

1.4 WHEN the Gallery API routes (`/api/media/photos` and `/api/media/albums`) query the `photos` and `photo_albums` tables THEN the system returns empty arrays because the tables contain no data

1.5 WHEN the Gallery API routes attempt to read from `photos` and `photo_albums` tables THEN Row Level Security (RLS) policies may block the queries if policies are misconfigured or too restrictive

1.6 WHEN a user attempts to view Stories THEN the system displays no stories because the `stories` table is empty or the API route is not properly configured

1.7 WHEN the frontend makes API calls to `/api/feed`, `/api/media/photos`, or `/api/media/albums` THEN the system may fail silently with `.catch(() => [])` handlers masking the actual errors

### Expected Behavior (Correct)

2.1 WHEN a user visits the Activity Feed page (`/activity`) THEN the system SHALL display recent family member additions, platform member joins, posts, and media uploads from the last 90 days

2.2 WHEN the Activity Feed API route (`/api/feed`) calls the `get_activity_feed()` RPC function THEN the system SHALL successfully execute the function and return a unified activity feed with data from `family_members`, `platform_members`, `member_posts`, and `photos` tables

2.3 WHEN a user visits the Gallery page (`/media`) THEN the system SHALL display all photo albums with cover images and photo counts, plus recent photos in a grid layout

2.4 WHEN the Gallery API routes query the `photos` and `photo_albums` tables THEN the system SHALL return existing albums and photos with proper metadata (URLs, dimensions, captions, tags)

2.5 WHEN the Gallery API routes read from `photos` and `photo_albums` tables THEN Row Level Security (RLS) policies SHALL allow public SELECT operations for authenticated and unauthenticated users

2.6 WHEN a user attempts to view Stories THEN the system SHALL display published stories with titles, excerpts, and metadata

2.7 WHEN the frontend makes API calls and encounters errors THEN the system SHALL log detailed error messages to the console for debugging purposes while gracefully handling failures

### Unchanged Behavior (Regression Prevention)

3.1 WHEN an admin user accesses admin-only API routes (`/api/admin/*`) THEN the system SHALL CONTINUE TO require authentication and proper authorization

3.2 WHEN the Activity Feed API route is called with pagination parameters (`limit` and `offset`) THEN the system SHALL CONTINUE TO respect those parameters and return the correct subset of results

3.3 WHEN the Gallery API routes return photo data THEN the system SHALL CONTINUE TO include all necessary fields (id, public_id, secure_url, width, height, format, caption, tags, created_at, album information)

3.4 WHEN the frontend displays photos using the Cloudinary loader THEN the system SHALL CONTINUE TO optimize images with automatic format selection and quality settings

3.5 WHEN RLS policies are applied to admin-writable tables (`family_members`, `platform_members`, `member_posts`) THEN the system SHALL CONTINUE TO restrict write operations to authenticated admin users only

3.6 WHEN the Supabase admin client (`supabaseAdmin`) is used in API routes THEN the system SHALL CONTINUE TO bypass RLS for server-side operations using the service role key

3.7 WHEN users navigate between pages (Activity Feed, Gallery, Family Tree) THEN the system SHALL CONTINUE TO maintain proper routing and navigation functionality
