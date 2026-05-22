# Supabase Migration Order

Run these against the linked Supabase project before relying on gallery, stories, feed, or search data.

## With Supabase CLI

Log in and link the project once:

```bash
npx supabase login
npx supabase link --project-ref <project-ref>
```

Apply the SQL files in this order:

```bash
npx supabase db query --linked --file supabase-migrations/001-stories-search-schema.sql
npx supabase db query --linked --file supabase-migrations/phase12-rpc-functions.sql
npx supabase db query --linked --file supabase-migrations/rls-policies.sql
npx supabase db query --linked --file supabase-migrations/seed-data.sql
npx supabase db query --linked --file supabase-migrations/social-rls-policies.sql
npx supabase db query --linked --file supabase-migrations/admin-status-compatibility.sql
```

Verify:

```bash
npm run verify:db
```

## Without CLI

Open Supabase Dashboard -> SQL Editor and run the same files in the same order.

## What These Files Provide

- `001-stories-search-schema.sql`: creates `stories`, `story_images`, and `search_vector` columns/indexes.
- `phase12-rpc-functions.sql`: creates `get_descendants`, `get_activity_feed`, and `unified_search`.
- `rls-policies.sql`: allows public read access for gallery and published stories.
- `seed-data.sql`: inserts sample albums, photos, and published stories for verification.
- `social-rls-policies.sql`: enables RLS for platform members, profiles, posts, comments, reactions, and story images with direct client access limited to public content, authenticated family content, or admins.
- `admin-status-compatibility.sql`: keeps RLS helper functions compatible with both `active` and legacy `approved` platform-member statuses.
