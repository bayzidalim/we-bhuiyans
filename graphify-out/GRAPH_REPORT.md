# Graph Report - webhuiyans  (2026-05-24)

## Corpus Check
- 118 files · ~73,271 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 326 nodes · 430 edges · 17 communities detected
- Extraction: 81% EXTRACTED · 19% INFERRED · 0% AMBIGUOUS · INFERRED: 83 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Community 0|Community 0]]
- [[_COMMUNITY_Community 1|Community 1]]
- [[_COMMUNITY_Community 2|Community 2]]
- [[_COMMUNITY_Community 3|Community 3]]
- [[_COMMUNITY_Community 4|Community 4]]
- [[_COMMUNITY_Community 5|Community 5]]
- [[_COMMUNITY_Community 6|Community 6]]
- [[_COMMUNITY_Community 7|Community 7]]
- [[_COMMUNITY_Community 8|Community 8]]
- [[_COMMUNITY_Community 9|Community 9]]
- [[_COMMUNITY_Community 10|Community 10]]
- [[_COMMUNITY_Community 13|Community 13]]
- [[_COMMUNITY_Community 18|Community 18]]
- [[_COMMUNITY_Community 21|Community 21]]
- [[_COMMUNITY_Community 22|Community 22]]
- [[_COMMUNITY_Community 46|Community 46]]
- [[_COMMUNITY_Community 47|Community 47]]

## God Nodes (most connected - your core abstractions)
1. `GET()` - 40 edges
2. `fetchAdminAPI()` - 30 edges
3. `POST()` - 22 edges
4. `apiFetch()` - 20 edges
5. `loadData()` - 13 edges
6. `DELETE()` - 12 edges
7. `runTests()` - 10 edges
8. `PUT()` - 9 edges
9. `handleSubmit()` - 8 edges
10. `assert()` - 8 edges

## Surprising Connections (you probably didn't know these)
- `getAncestors()` --calls--> `GET()`  [INFERRED]
  frontend/app/family-tree/useTreeRenderer.ts → frontend/app/api/media/albums/[id]/route.ts
- `getDescendants()` --calls--> `GET()`  [INFERRED]
  frontend/app/family-tree/useTreeRenderer.ts → frontend/app/api/media/albums/[id]/route.ts
- `parseFamilyData()` --calls--> `loadData()`  [INFERRED]
  frontend/app/family-tree/parser.ts → frontend/app/admin/media/page.tsx
- `detectCircularAncestry()` --calls--> `GET()`  [INFERRED]
  frontend/app/family-tree/memberSchema.ts → frontend/app/api/media/albums/[id]/route.ts
- `loadData()` --calls--> `fetchPlatformMembers()`  [INFERRED]
  frontend/app/admin/media/page.tsx → frontend/app/lib/api.ts

## Hyperedges (group relationships)
- **Family Tree Rendering Pipeline** — treecanvas, usetreerenderer, computelayout, treecontrolpanel, nodedetailmodal [INFERRED 0.85]
- **Authentication System** — authcontext, authprovider, useauth_hook, memberprofile_type [EXTRACTED 0.95]
- **Admin Member Management Flow** — page_admin_members, memberstable, page_add_member, addmemberform, page_edit_member, editmemberform, page_admin_member_profile, admintimelinemanager [INFERRED 0.90]
- **Media Display Pipeline** — photogrid, lightbox, cloudinaryloader, page_media, page_album_detail [EXTRACTED 0.92]
- **Member Profile View Components** — page_member_profile, membertimeline, postcomments [EXTRACTED 0.90]
- **Backend Route Registration (Fastify Server)** — server_fastify, route_feed, route_stories, route_posts, route_auth, route_uploads, route_profiles, route_admin, route_people, route_search, route_public_media [EXTRACTED 0.98]
- **Admin Protection Layer** — requireadmin, route_admin, route_uploads [EXTRACTED 0.95]
- **Backend Services Layer** — service_user, service_cloudinary, service_notifications [EXTRACTED 0.92]
- **Platform Features Overview** — family_tree_feature, admin_dashboard_feature, cloudinary_integration, supabase_auth_feature, search_vector_fts [EXTRACTED 0.90]

## Communities

### Community 0 - "Community 0"
Cohesion: 0.06
Nodes (19): badRequest(), ensureProfile(), extractToken(), getAuthUser(), getProfile(), notFound(), requireAdmin(), requireAuth() (+11 more)

### Community 1 - "Community 1"
Cohesion: 0.08
Nodes (37): handleDelete(), handleSubmit(), handleUpload(), createMemberPost(), createPlatformMember(), deleteComment(), deleteMemberPost(), deletePlatformMember() (+29 more)

### Community 2 - "Community 2"
Cohesion: 0.08
Nodes (24): handleSubmit(), addPostComment(), apiFetch(), createStory(), deleteStory(), fetchPostComments(), fetchProfile(), updateStory() (+16 more)

### Community 3 - "Community 3"
Cohesion: 0.32
Nodes (12): cloudinaryLoader(), assert(), runTests(), sleep(), testAdminAuthRequired(), testAdminMemberManagement(), testCloudinaryLoader(), testFamilyTreeRoutes() (+4 more)

### Community 4 - "Community 4"
Cohesion: 0.23
Nodes (6): deleteAlbum(), deletePhoto(), loadData(), saveAlbum(), savePhoto(), parseFamilyData()

### Community 5 - "Community 5"
Cohesion: 0.18
Nodes (4): getResponsiveDesign(), getAncestors(), getDescendants(), useTreeRenderer()

### Community 6 - "Community 6"
Cohesion: 0.32
Nodes (5): handleMarkAllRead(), handleNotificationClick(), handleVisibilityChange(), startPolling(), stopPolling()

### Community 7 - "Community 7"
Cohesion: 0.46
Nodes (7): runTests(), testAlbumsTableNotEmpty(), testPhotosHaveRecentData(), testPhotosTableNotEmpty(), testRLSPoliciesAllowSelect(), testRPCFunctionExists(), testStoriesTableNotEmpty()

### Community 8 - "Community 8"
Cohesion: 0.33
Nodes (2): detectCircularAncestry(), validateMember()

### Community 9 - "Community 9"
Cohesion: 0.48
Nodes (5): getErrorMessage(), handleForgotPassword(), handleGoogleLogin(), handleSignIn(), handleSignUp()

### Community 10 - "Community 10"
Cohesion: 0.4
Nodes (2): AdminLayout(), useToast()

### Community 13 - "Community 13"
Cohesion: 0.5
Nodes (2): useAuth(), AuthGuard()

### Community 18 - "Community 18"
Cohesion: 1.0
Nodes (2): getRelationships(), NodeDetailModal()

### Community 21 - "Community 21"
Cohesion: 0.67
Nodes (3): Admin Dashboard Feature, Family Tree Feature (Public HTML5 Canvas), Frontend README

### Community 22 - "Community 22"
Cohesion: 0.67
Nodes (3): Cloudinary Media Integration, Backend README, Supabase Authentication Feature

### Community 46 - "Community 46"
Cohesion: 1.0
Nodes (2): Project README (We Bhuiyans), We Bhuiyans Family Archive Platform

### Community 47 - "Community 47"
Cohesion: 1.0
Nodes (2): PostgreSQL search_vector Full-Text Search, Unified Search Architecture Doc

## Knowledge Gaps
- **8 isolated node(s):** `Project README (We Bhuiyans)`, `Unified Search Architecture Doc`, `We Bhuiyans Family Archive Platform`, `Family Tree Feature (Public HTML5 Canvas)`, `Admin Dashboard Feature` (+3 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **Thin community `Community 8`** (7 nodes): `memberSchema.ts`, `applyRelationshipConsistency()`, `createEmptyMemberForm()`, `detectCircularAncestry()`, `ensureSpouseConsistency()`, `generateMemberId()`, `validateMember()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 10`** (5 nodes): `layout.tsx`, `ToastContext.tsx`, `AdminLayout()`, `ToastProvider()`, `useToast()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 13`** (4 nodes): `AuthGuard.tsx`, `AuthContext.tsx`, `useAuth()`, `AuthGuard()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 18`** (3 nodes): `NodeDetailModal.tsx`, `getRelationships()`, `NodeDetailModal()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 46`** (2 nodes): `Project README (We Bhuiyans)`, `We Bhuiyans Family Archive Platform`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 47`** (2 nodes): `PostgreSQL search_vector Full-Text Search`, `Unified Search Architecture Doc`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `GET()` connect `Community 0` to `Community 8`, `Community 5`?**
  _High betweenness centrality (0.046) - this node is a cross-community bridge._
- **Why does `fetchAdminAPI()` connect `Community 1` to `Community 2`, `Community 4`?**
  _High betweenness centrality (0.044) - this node is a cross-community bridge._
- **Why does `apiFetch()` connect `Community 2` to `Community 1`, `Community 4`?**
  _High betweenness centrality (0.032) - this node is a cross-community bridge._
- **Are the 12 inferred relationships involving `GET()` (e.g. with `detectCircularAncestry()` and `getAncestors()`) actually correct?**
  _`GET()` has 12 INFERRED edges - model-reasoned connections that need verification._
- **Are the 17 inferred relationships involving `fetchAdminAPI()` (e.g. with `loadStats()` and `loadMembers()`) actually correct?**
  _`fetchAdminAPI()` has 17 INFERRED edges - model-reasoned connections that need verification._
- **Are the 6 inferred relationships involving `POST()` (e.g. with `requireVisiblePost()` and `badRequest()`) actually correct?**
  _`POST()` has 6 INFERRED edges - model-reasoned connections that need verification._
- **Are the 8 inferred relationships involving `apiFetch()` (e.g. with `loadStories()` and `startEdit()`) actually correct?**
  _`apiFetch()` has 8 INFERRED edges - model-reasoned connections that need verification._