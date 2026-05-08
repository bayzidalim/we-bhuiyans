# Serverless Migration: Fly.io Backend → Vercel API Routes + Supabase

**Status: ✅ Approved — ready to execute**

Remove the standalone Fastify backend entirely. Replace every backend route with a Next.js API Route (`app/api/…/route.ts`) that calls Supabase directly via the JS SDK using the **service role key** (server-side only). The frontend stays on Vercel; the database stays on Supabase. No other infrastructure required.

---

## User Review Required

> [!IMPORTANT]
> **Breaking change to `next.config.ts`**: The current config rewrites all `/api/*` requests to the Fly.io backend. After migration the `rewrites()` block must be **removed** entirely — Next.js will serve those routes natively. We will update this as part of Phase 1.

> [!IMPORTANT]
> **`NEXT_PUBLIC_API_URL` is no longer needed.** The frontend `lib/api.ts` currently constructs URLs like `http://fly-backend.io/api/admin/…`. Post-migration all calls become `/api/admin/…` (same-origin). The `apiFetch` / `fetchPublicAPI` helpers in `lib/api.ts` will be simplified to remove the absolute base URL.

> [!WARNING]
> **Service Role Key must never be exposed to the browser.** It must only ever appear in server-side API routes (never in a `NEXT_PUBLIC_*` env var). We will use `SUPABASE_SERVICE_ROLE_KEY` (no `NEXT_PUBLIC_` prefix).

> [!NOTE]
> **Cloudinary secret stays secret.** We will use the "signed upload" approach — a Vercel API route generates a short-lived signature, the browser uploads directly to Cloudinary. The `CLOUDINARY_URL` secret lives only in Vercel env vars.

---

## Decisions Made

> [!NOTE]
> **`publish-tree` endpoint** → **Option A confirmed.** The endpoint queries Supabase and returns the family tree JSON directly in the response body. The public family tree page reads Supabase directly — no static file, no disk writes. The Fastify `export-family-tree` script will be deleted.

> [!NOTE]
> **Rate limiting** → **Skipped.** The Fastify global 120 req/min limit will not be ported. Vercel's own infrastructure provides baseline DDoS protection. Can be revisited later with `@upstash/ratelimit` if needed.

---

## Architecture After Migration

```
Browser
  │
  ├─ GET/POST /api/...          → Next.js App Router API Routes (Vercel)
  │     └─ uses supabase-js (service_role) → Supabase Postgres
  │
  ├─ POST /api/upload/sign      → Vercel API Route (signs Cloudinary request)
  │     └─ Browser uploads file directly to Cloudinary
  │
  └─ All auth tokens            → Supabase Auth (unchanged)
```

---

## Proposed Changes

### Phase 0 — Foundation (do first, nothing breaks yet)

#### [MODIFY] [next.config.ts](file:///Users/shsajib/Development/webhuiyans/frontend/next.config.ts)
- Remove the `rewrites()` block. Next.js will handle `/api/*` natively.

#### [NEW] `frontend/app/lib/supabaseServer.ts`
- Create a **server-side-only** Supabase client using `SUPABASE_SERVICE_ROLE_KEY`.
- This is the equivalent of the backend's `pool` + admin Supabase client combined.
- Example:
  ```ts
  import { createClient } from '@supabase/supabase-js';
  export const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
  ```

#### [NEW] `frontend/app/lib/authHelpers.ts`
- Server-side helper functions replacing `requireAuth`, `requireProfile`, `requireAdmin` middleware:
  ```ts
  // getAuthUser(request: Request) → user | null
  // getProfile(userId: string) → platform_member | null
  // ensureProfile(user) → platform_member (auto-creates if missing)
  // requireAdminOrUnauth(request) → { user, profile } | NextResponse(401/403)
  ```

#### [MODIFY] [.env.local](file:///Users/shsajib/Development/webhuiyans/frontend/.env.local)
- **Add** (server-side only, no `NEXT_PUBLIC_` prefix):
  - `SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>`
  - `CLOUDINARY_URL=cloudinary://key:secret@cloudname`
- **Remove** (no longer needed):
  - `NEXT_PUBLIC_API_URL`
  - `BACKEND_URL`

#### [MODIFY] [api.ts](file:///Users/shsajib/Development/webhuiyans/frontend/app/lib/api.ts)
- Remove `BASE_URL` / `API_BASE` absolute URL construction
- Change all `fetch(${API_BASE}${endpoint})` → `fetch(/api${endpoint})` (relative URL)
- This works because frontend and API routes are on the same domain on Vercel

---

### Phase 1 — Auth Routes

#### [NEW] `frontend/app/api/auth/route.ts`
Replaces: `backend/src/routes/auth.js`

Current backend `auth.js` is essentially just the Supabase auth webhook handler for `notifyGuestSignup`. Port it directly.

---

### Phase 2 — People Routes

#### [NEW] `frontend/app/api/people/[id]/route.ts`
#### [NEW] `frontend/app/api/people/[id]/parents/route.ts`
#### [NEW] `frontend/app/api/people/[id]/children/route.ts`
#### [NEW] `frontend/app/api/people/[id]/spouses/route.ts`
#### [NEW] `frontend/app/api/people/[id]/tree/route.ts`

Replaces: `backend/src/routes/people.js`

Auth: `requireAuth` → call `getAuthUser()` helper at top of each handler.
Queries: replace `pool.connect()` + `client.query(sql, params)` with `supabaseAdmin.rpc()` or `supabaseAdmin.from('family_members').select(...)`.

> [!NOTE]
> The recursive CTE `/:id/tree` query cannot be expressed with the Supabase JS builder — it must use `supabaseAdmin.rpc('get_descendants', { member_id: id })`. We will create a Postgres function in Supabase for this, OR use `supabaseAdmin` with a raw query via `supabase.rpc()`.

---

### Phase 3 — Public Media Routes

#### [NEW] `frontend/app/api/media/albums/route.ts`
#### [NEW] `frontend/app/api/media/albums/[id]/route.ts`
#### [NEW] `frontend/app/api/media/photos/route.ts`

Replaces: `backend/src/routes/public_media.js`

Auth: `requireAuth` → `getAuthUser()` helper.
All queries are simple `SELECT` → use `supabaseAdmin.from()` builder directly.

---

### Phase 4 — Stories Routes

#### [NEW] `frontend/app/api/stories/route.ts`
#### [NEW] `frontend/app/api/stories/[id]/route.ts`
#### [NEW] `frontend/app/api/stories/[id]/images/route.ts`

Replaces: `backend/src/routes/stories.js`

- `GET /stories` and `GET /stories/:id` — auth required (`requireAuth`) → `getAuthUser()`
- `POST`, `PUT`, `DELETE` — admin required → `requireAdminOrUnauth()` helper
- After creating a story, fire `createNotification()` (translated to a direct Supabase insert)

---

### Phase 5 — Profile Routes

#### [NEW] `frontend/app/api/profile/[memberId]/route.ts`
#### [NEW] `frontend/app/api/profile/[memberId]/posts/route.ts`

Replaces: `backend/src/routes/profiles.js`

- Visibility logic (check `member_profiles.visibility`, conditionally require auth) stays the same, just uses `getAuthUser()` instead of Fastify middleware.
- Complex JOIN query (profile + family member name) → use `supabaseAdmin.rpc()` or raw SQL via Supabase.

---

### Phase 6 — Posts Routes

#### [NEW] `frontend/app/api/posts/[postId]/react/route.ts`
#### [NEW] `frontend/app/api/posts/[postId]/comments/route.ts`

Replaces: `backend/src/routes/posts.js`

All queries are simple inserts/selects — translate directly to `supabaseAdmin.from()`.

---

### Phase 7 — Feed Route

#### [NEW] `frontend/app/api/feed/route.ts`

Replaces: `backend/src/routes/feed.js`

Auth: `requireProfile` → `ensureProfile()` helper (auto-creates platform member row if missing).

> [!NOTE]
> The big `WITH activities AS (...)` UNION query cannot be expressed with the Supabase JS builder. Must use `supabaseAdmin.rpc('get_activity_feed', { lim, off })` with a corresponding Postgres function. We will create this SQL function in Supabase.

---

### Phase 8 — Search Route

#### [NEW] `frontend/app/api/search/route.ts`

Replaces: `backend/src/routes/search.js`

Uses `plainto_tsquery` and `search_vector` — must use `supabaseAdmin.rpc('unified_search', { query: q })`. We will create this Postgres function in Supabase (wrapping the existing 4-query logic).

---

### Phase 9 — Admin Routes

#### [NEW] `frontend/app/api/admin/members/route.ts`
#### [NEW] `frontend/app/api/admin/members/[id]/route.ts`
#### [NEW] `frontend/app/api/admin/members/[id]/relations/route.ts`
#### [NEW] `frontend/app/api/admin/members/[id]/parents/route.ts`
#### [NEW] `frontend/app/api/admin/marriages/route.ts`
#### [NEW] `frontend/app/api/admin/marriages/[id]/route.ts`
#### [NEW] `frontend/app/api/admin/platform-members/route.ts`
#### [NEW] `frontend/app/api/admin/platform-members/[id]/route.ts`
#### [NEW] `frontend/app/api/admin/profile/[platformMemberId]/route.ts`
#### [NEW] `frontend/app/api/admin/profile/[platformMemberId]/posts/route.ts`
#### [NEW] `frontend/app/api/admin/posts/[id]/route.ts`
#### [NEW] `frontend/app/api/admin/comments/[id]/route.ts`
#### [NEW] `frontend/app/api/admin/albums/route.ts`
#### [NEW] `frontend/app/api/admin/albums/[id]/route.ts`
#### [NEW] `frontend/app/api/admin/photos/route.ts`
#### [NEW] `frontend/app/api/admin/photos/[id]/route.ts`
#### [NEW] `frontend/app/api/admin/publish-tree/route.ts`
#### [NEW] `frontend/app/api/admin/health/route.ts`

Replaces: `backend/src/routes/admin.js`

All routes protected by `requireAdminOrUnauth()`. Each route is a straightforward translation of the existing SQL → `supabaseAdmin.from()` or `supabaseAdmin.rpc()`.

The `publish-tree` endpoint: query Supabase for all `family_members` + `marriages`, assemble the tree JSON, and **return it directly in the response body**. The frontend receives it and uses it in state. No file written to disk.

---

### Phase 10 — Notifications Route

#### [NEW] `frontend/app/api/admin/notifications/route.ts`
#### [NEW] `frontend/app/api/admin/notifications/[id]/read/route.ts`
#### [NEW] `frontend/app/api/admin/notifications/read-all/route.ts`

Replaces: `backend/src/routes/notifications.js`

Protected by `requireAdminOrUnauth()`. All queries → `supabaseAdmin.from('notifications')`.

---

### Phase 11 — Cloudinary Upload

#### [NEW] `frontend/app/api/admin/uploads/sign/route.ts`
#### [DELETE] `frontend/app/api/admin/uploads/image/route.ts` — _NOT created_ (browser uploads directly)

Replaces: `backend/src/routes/uploads.js`

**Strategy — Signed Uploads:**
1. `POST /api/admin/uploads/sign` (admin protected): Uses `CLOUDINARY_URL` secret to generate a `signature` + `timestamp`. Returns `{ signature, timestamp, api_key, cloud_name, folder }`.
2. Browser receives signature, constructs `FormData`, and POSTs directly to `https://api.cloudinary.com/v1_1/<cloud>/image/upload` — bypassing Vercel entirely for the binary payload.
3. Cloudinary returns `{ public_id, secure_url, width, height, format }` to the browser.
4. Browser then calls your existing `POST /api/admin/photos` to save metadata to Supabase.

This keeps binary data off Vercel (no 4.5MB body limit hit), and the API secret never reaches the browser.

#### [MODIFY] Cloudinary upload component in frontend
Update the upload component to use the two-step flow: `sign → upload to Cloudinary → save metadata`.

---

### Phase 12 — SQL Supabase Functions (Postgres)

New functions to create via Supabase SQL Editor (needed for complex queries):

| Function name | Purpose |
|---|---|
| `get_descendants(member_id uuid)` | Recursive CTE for `/:id/tree` |
| `get_activity_feed(lim int, off int)` | UNION CTE for `/api/feed` |
| `unified_search(query text)` | 4-table FTS search for `/api/search` |

These are one-time SQL migrations run in the Supabase dashboard. They require no changes to your existing schema.

---

### Phase 13 — Vercel Environment Variables

Add these to your Vercel project settings (Dashboard → Settings → Environment Variables):

| Variable | Value | Exposed to browser? |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL | ✅ Yes |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your anon key | ✅ Yes |
| `SUPABASE_SERVICE_ROLE_KEY` | Your service role key | ❌ No |
| `CLOUDINARY_URL` | `cloudinary://key:secret@cloud` | ❌ No |

**Remove from Vercel** (no longer needed):
- `NEXT_PUBLIC_API_URL`
- `BACKEND_URL`
- `ALLOWED_ORIGINS`

---

### Phase 14 — Decommission Fly.io

Once all routes are live and verified:

1. Delete the `backend/` directory from the repo (or archive it in a branch)
2. Run `fly apps destroy <app-name>` to shut down the Fly.io app
3. Remove `fly.toml`, `Dockerfile`, `.dockerignore` from the backend
4. Remove the `/deploy-backend` workflow from `.agent/workflows/`

---

## Execution Order Summary

```
Phase 0  → Foundation (server client, auth helpers, env vars, next.config)
Phase 1  → Auth routes
Phase 2  → People routes
Phase 3  → Public media routes
Phase 4  → Stories routes
Phase 5  → Profile routes
Phase 6  → Posts routes
Phase 7  → Feed route + Supabase RPC function
Phase 8  → Search route + Supabase RPC function
Phase 9  → Admin routes (largest phase)
Phase 10 → Notifications routes
Phase 11 → Cloudinary signed uploads
Phase 12 → Supabase SQL functions (can be done alongside phases 7/8)
Phase 13 → Vercel env vars
Phase 14 → Decommission Fly.io
```

> [!TIP]
> **Phased deployment strategy**: After Phase 0, you can deploy each phase to Vercel and verify it works — the Fly.io backend can stay running in parallel until Phase 14. You do NOT need to do this all at once.

---

## Verification Plan

### Automated
- After each phase, run `npm run build` in the `frontend/` dir to catch TypeScript errors
- Test each new API route locally with `npm run dev` + a REST client (Postman / curl)

### Manual Checklist (per phase)
- [ ] Family tree public page loads (reads from Supabase directly)
- [ ] Admin login + dashboard loads
- [ ] Admin CRUD: add/edit/delete family member
- [ ] Admin CRUD: albums and photos
- [ ] Upload image → Cloudinary signed flow works
- [ ] Member profile page loads (visibility rules respected)
- [ ] Stories list and detail load
- [ ] Feed loads for authenticated users
- [ ] Search returns results
- [ ] Notifications appear and can be marked read
- [ ] `npm run build` passes with zero type errors

### Final Check
- Confirm Fly.io backend is completely offline and all features still work
- Check Vercel function logs for any runtime errors
