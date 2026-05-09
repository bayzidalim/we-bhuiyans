# Graph Report - webhuiyans  (2026-05-09)

## Corpus Check
- 101 files · ~50,457 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 241 nodes · 289 edges · 15 communities detected
- Extraction: 81% EXTRACTED · 19% INFERRED · 0% AMBIGUOUS · INFERRED: 56 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Community 0|Community 0]]
- [[_COMMUNITY_Community 1|Community 1]]
- [[_COMMUNITY_Community 2|Community 2]]
- [[_COMMUNITY_Community 3|Community 3]]
- [[_COMMUNITY_Community 4|Community 4]]
- [[_COMMUNITY_Community 5|Community 5]]
- [[_COMMUNITY_Community 6|Community 6]]
- [[_COMMUNITY_Community 8|Community 8]]
- [[_COMMUNITY_Community 9|Community 9]]
- [[_COMMUNITY_Community 11|Community 11]]
- [[_COMMUNITY_Community 14|Community 14]]
- [[_COMMUNITY_Community 15|Community 15]]
- [[_COMMUNITY_Community 16|Community 16]]
- [[_COMMUNITY_Community 35|Community 35]]
- [[_COMMUNITY_Community 36|Community 36]]

## God Nodes (most connected - your core abstractions)
1. `GET()` - 37 edges
2. `fetchAdminAPI()` - 23 edges
3. `POST()` - 20 edges
4. `apiFetch()` - 14 edges
5. `DELETE()` - 11 edges
6. `loadData()` - 10 edges
7. `PUT()` - 9 edges
8. `requireAdmin()` - 7 edges
9. `notFound()` - 6 edges
10. `requireProfile()` - 5 edges

## Surprising Connections (you probably didn't know these)
- `getAncestors()` --calls--> `GET()`  [INFERRED]
  frontend/app/family-tree/useTreeRenderer.ts → frontend/app/api/media/albums/[id]/route.ts
- `getDescendants()` --calls--> `GET()`  [INFERRED]
  frontend/app/family-tree/useTreeRenderer.ts → frontend/app/api/media/albums/[id]/route.ts
- `handleUpload()` --calls--> `fetchAdminAPI()`  [INFERRED]
  frontend/app/admin/members/[id]/profile/AdminTimelineManager.tsx → frontend/app/lib/api.ts
- `parseFamilyData()` --calls--> `loadData()`  [INFERRED]
  frontend/app/family-tree/parser.ts → frontend/app/admin/media/page.tsx
- `detectCircularAncestry()` --calls--> `GET()`  [INFERRED]
  frontend/app/family-tree/memberSchema.ts → frontend/app/api/media/albums/[id]/route.ts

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
Cohesion: 0.08
Nodes (14): badRequest(), ensureProfile(), extractToken(), getAuthUser(), getProfile(), notFound(), requireAdmin(), requireAuth() (+6 more)

### Community 1 - "Community 1"
Cohesion: 0.09
Nodes (30): createMemberPost(), createPlatformMember(), createStory(), deleteComment(), deleteMemberPost(), deletePlatformMember(), deleteStory(), fetchAdminAPI() (+22 more)

### Community 2 - "Community 2"
Cohesion: 0.11
Nodes (12): handleSubmit(), addPostComment(), apiFetch(), fetchActivityFeed(), fetchPostComments(), fetchProfile(), fetchData(), handleSubmit() (+4 more)

### Community 3 - "Community 3"
Cohesion: 0.12
Nodes (2): parseCloudinaryUrl(), POST()

### Community 4 - "Community 4"
Cohesion: 0.18
Nodes (4): getResponsiveDesign(), getAncestors(), getDescendants(), useTreeRenderer()

### Community 5 - "Community 5"
Cohesion: 0.24
Nodes (8): handleDelete(), handleSubmit(), handleUpload(), loadPosts(), fetchMemberPosts(), reactToPost(), handleReact(), loadPosts()

### Community 6 - "Community 6"
Cohesion: 0.33
Nodes (2): detectCircularAncestry(), validateMember()

### Community 8 - "Community 8"
Cohesion: 0.33
Nodes (2): handleMarkAllRead(), handleNotificationClick()

### Community 9 - "Community 9"
Cohesion: 0.53
Nodes (4): getAlbum(), getAlbums(), getBaseUrl(), getRecentPhotos()

### Community 11 - "Community 11"
Cohesion: 0.5
Nodes (2): useAuth(), AuthGuard()

### Community 14 - "Community 14"
Cohesion: 1.0
Nodes (2): getRelationships(), NodeDetailModal()

### Community 15 - "Community 15"
Cohesion: 0.67
Nodes (3): Admin Dashboard Feature, Family Tree Feature (Public HTML5 Canvas), Frontend README

### Community 16 - "Community 16"
Cohesion: 0.67
Nodes (3): Cloudinary Media Integration, Backend README, Supabase Authentication Feature

### Community 35 - "Community 35"
Cohesion: 1.0
Nodes (2): Project README (We Bhuiyans), We Bhuiyans Family Archive Platform

### Community 36 - "Community 36"
Cohesion: 1.0
Nodes (2): PostgreSQL search_vector Full-Text Search, Unified Search Architecture Doc

## Knowledge Gaps
- **8 isolated node(s):** `Project README (We Bhuiyans)`, `Unified Search Architecture Doc`, `We Bhuiyans Family Archive Platform`, `Family Tree Feature (Public HTML5 Canvas)`, `Admin Dashboard Feature` (+3 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **Thin community `Community 3`** (17 nodes): `route.ts`, `route.ts`, `route.ts`, `route.ts`, `route.ts`, `route.ts`, `route.ts`, `route.ts`, `route.ts`, `route.ts`, `route.ts`, `route.ts`, `route.ts`, `route.ts`, `route.ts`, `parseCloudinaryUrl()`, `POST()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 6`** (7 nodes): `memberSchema.ts`, `applyRelationshipConsistency()`, `createEmptyMemberForm()`, `detectCircularAncestry()`, `ensureSpouseConsistency()`, `generateMemberId()`, `validateMember()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 8`** (6 nodes): `NotificationBell.tsx`, `formatTime()`, `getNotificationIcon()`, `handleClickOutside()`, `handleMarkAllRead()`, `handleNotificationClick()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 11`** (4 nodes): `AuthGuard.tsx`, `AuthContext.tsx`, `useAuth()`, `AuthGuard()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 14`** (3 nodes): `NodeDetailModal.tsx`, `getRelationships()`, `NodeDetailModal()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 35`** (2 nodes): `Project README (We Bhuiyans)`, `We Bhuiyans Family Archive Platform`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 36`** (2 nodes): `PostgreSQL search_vector Full-Text Search`, `Unified Search Architecture Doc`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `GET()` connect `Community 0` to `Community 3`, `Community 4`, `Community 6`?**
  _High betweenness centrality (0.073) - this node is a cross-community bridge._
- **Why does `fetchAdminAPI()` connect `Community 1` to `Community 2`, `Community 5`?**
  _High betweenness centrality (0.032) - this node is a cross-community bridge._
- **Why does `apiFetch()` connect `Community 2` to `Community 1`, `Community 5`?**
  _High betweenness centrality (0.031) - this node is a cross-community bridge._
- **Are the 11 inferred relationships involving `GET()` (e.g. with `detectCircularAncestry()` and `getAncestors()`) actually correct?**
  _`GET()` has 11 INFERRED edges - model-reasoned connections that need verification._
- **Are the 6 inferred relationships involving `fetchAdminAPI()` (e.g. with `loadStats()` and `loadData()`) actually correct?**
  _`fetchAdminAPI()` has 6 INFERRED edges - model-reasoned connections that need verification._
- **Are the 4 inferred relationships involving `POST()` (e.g. with `badRequest()` and `notFound()`) actually correct?**
  _`POST()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **Are the 6 inferred relationships involving `apiFetch()` (e.g. with `loadMembers()` and `handleSubmit()`) actually correct?**
  _`apiFetch()` has 6 INFERRED edges - model-reasoned connections that need verification._