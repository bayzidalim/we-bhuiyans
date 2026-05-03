# Graph Report - webhuiyans  (2026-05-04)

## Corpus Check
- 82 files · ~54,429 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 248 nodes · 247 edges · 17 communities detected
- Extraction: 88% EXTRACTED · 12% INFERRED · 0% AMBIGUOUS · INFERRED: 30 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Community 0|Community 0]]
- [[_COMMUNITY_Community 1|Community 1]]
- [[_COMMUNITY_Community 2|Community 2]]
- [[_COMMUNITY_Community 3|Community 3]]
- [[_COMMUNITY_Community 4|Community 4]]
- [[_COMMUNITY_Community 5|Community 5]]
- [[_COMMUNITY_Community 7|Community 7]]
- [[_COMMUNITY_Community 8|Community 8]]
- [[_COMMUNITY_Community 9|Community 9]]
- [[_COMMUNITY_Community 12|Community 12]]
- [[_COMMUNITY_Community 14|Community 14]]
- [[_COMMUNITY_Community 15|Community 15]]
- [[_COMMUNITY_Community 17|Community 17]]
- [[_COMMUNITY_Community 19|Community 19]]
- [[_COMMUNITY_Community 20|Community 20]]
- [[_COMMUNITY_Community 55|Community 55]]
- [[_COMMUNITY_Community 56|Community 56]]

## God Nodes (most connected - your core abstractions)
1. `fetchAdminAPI()` - 22 edges
2. `apiFetch()` - 13 edges
3. `loadData()` - 10 edges
4. `exportFamilyTree()` - 7 edges
5. `handleSubmit()` - 4 edges
6. `loadPosts()` - 4 edges
7. `fetchPublicAPI()` - 4 edges
8. `fetchMemberPosts()` - 4 edges
9. `runMigration()` - 4 edges
10. `runAllMigrations()` - 4 edges

## Surprising Connections (you probably didn't know these)
- `parseFamilyData()` --calls--> `loadData()`  [INFERRED]
  frontend/app/family-tree/parser.ts → frontend/app/admin/media/page.tsx
- `loadData()` --calls--> `apiFetch()`  [INFERRED]
  frontend/app/admin/media/page.tsx → frontend/app/lib/api.ts
- `loadStats()` --calls--> `fetchAdminAPI()`  [INFERRED]
  frontend/app/admin/page.tsx → frontend/app/lib/api.ts
- `loadMembers()` --calls--> `apiFetch()`  [INFERRED]
  frontend/app/admin/members/MembersTable.tsx → frontend/app/lib/api.ts
- `handleSubmit()` --calls--> `apiFetch()`  [INFERRED]
  frontend/app/admin/members/add/AddMemberForm.tsx → frontend/app/lib/api.ts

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
Cohesion: 0.09
Nodes (28): createPlatformMember(), createStory(), deleteComment(), deletePlatformMember(), deleteStory(), fetchAdminAPI(), fetchNotifications(), fetchPlatformMembers() (+20 more)

### Community 1 - "Community 1"
Cohesion: 0.11
Nodes (12): handleSubmit(), addPostComment(), apiFetch(), fetchActivityFeed(), fetchPostComments(), fetchProfile(), fetchData(), handleSubmit() (+4 more)

### Community 2 - "Community 2"
Cohesion: 0.2
Nodes (9): handleDelete(), handleSubmit(), loadPosts(), createMemberPost(), deleteMemberPost(), fetchMemberPosts(), reactToPost(), handleReact() (+1 more)

### Community 3 - "Community 3"
Cohesion: 0.18
Nodes (2): getResponsiveDesign(), useTreeRenderer()

### Community 4 - "Community 4"
Cohesion: 0.46
Nodes (7): convertToTreeFormat(), exportFamilyTree(), fetchMarriages(), fetchMembers(), getCurrentVersion(), saveVersionedSnapshot(), validateTree()

### Community 5 - "Community 5"
Cohesion: 0.33
Nodes (2): detectCircularAncestry(), validateMember()

### Community 7 - "Community 7"
Cohesion: 0.33
Nodes (2): markNotificationRead(), handleNotificationClick()

### Community 8 - "Community 8"
Cohesion: 0.73
Nodes (5): getMigrationFiles(), main(), runAllMigrations(), runCombinedMigration(), runMigration()

### Community 9 - "Community 9"
Cohesion: 0.47
Nodes (4): requireAdmin(), requireAuth(), requireProfile(), ensureUserProfile()

### Community 12 - "Community 12"
Cohesion: 0.7
Nodes (4): createNotification(), notifyGuestSignup(), notifyMediaUpload(), notifyStorySubmission()

### Community 14 - "Community 14"
Cohesion: 0.5
Nodes (2): useAuth(), AuthGuard()

### Community 15 - "Community 15"
Cohesion: 1.0
Nodes (3): random(), randomInt(), seed()

### Community 17 - "Community 17"
Cohesion: 1.0
Nodes (2): getRelationships(), NodeDetailModal()

### Community 19 - "Community 19"
Cohesion: 0.67
Nodes (3): Admin Dashboard Feature, Family Tree Feature (Public HTML5 Canvas), Frontend README

### Community 20 - "Community 20"
Cohesion: 0.67
Nodes (3): Cloudinary Media Integration, Backend README, Supabase Authentication Feature

### Community 55 - "Community 55"
Cohesion: 1.0
Nodes (2): Project README (We Bhuiyans), We Bhuiyans Family Archive Platform

### Community 56 - "Community 56"
Cohesion: 1.0
Nodes (2): PostgreSQL search_vector Full-Text Search, Unified Search Architecture Doc

## Knowledge Gaps
- **8 isolated node(s):** `Project README (We Bhuiyans)`, `Unified Search Architecture Doc`, `We Bhuiyans Family Archive Platform`, `Family Tree Feature (Public HTML5 Canvas)`, `Admin Dashboard Feature` (+3 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **Thin community `Community 3`** (11 nodes): `types.ts`, `useTreeRenderer.ts`, `getDeviceType()`, `getResponsiveDesign()`, `buildRelationshipMaps()`, `calculateFitView()`, `computeLayout()`, `getAncestors()`, `getDescendants()`, `roundRect()`, `useTreeRenderer()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 5`** (7 nodes): `memberSchema.ts`, `applyRelationshipConsistency()`, `createEmptyMemberForm()`, `detectCircularAncestry()`, `ensureSpouseConsistency()`, `generateMemberId()`, `validateMember()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 7`** (6 nodes): `markNotificationRead()`, `NotificationBell.tsx`, `formatTime()`, `getNotificationIcon()`, `handleClickOutside()`, `handleNotificationClick()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 14`** (4 nodes): `useAuth()`, `AuthGuard()`, `AuthGuard.tsx`, `AuthContext.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 17`** (3 nodes): `NodeDetailModal.tsx`, `getRelationships()`, `NodeDetailModal()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 55`** (2 nodes): `Project README (We Bhuiyans)`, `We Bhuiyans Family Archive Platform`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 56`** (2 nodes): `PostgreSQL search_vector Full-Text Search`, `Unified Search Architecture Doc`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `fetchAdminAPI()` connect `Community 0` to `Community 1`, `Community 2`, `Community 7`?**
  _High betweenness centrality (0.031) - this node is a cross-community bridge._
- **Why does `apiFetch()` connect `Community 1` to `Community 0`, `Community 2`?**
  _High betweenness centrality (0.029) - this node is a cross-community bridge._
- **Why does `loadData()` connect `Community 0` to `Community 1`?**
  _High betweenness centrality (0.015) - this node is a cross-community bridge._
- **Are the 5 inferred relationships involving `fetchAdminAPI()` (e.g. with `loadStats()` and `loadData()`) actually correct?**
  _`fetchAdminAPI()` has 5 INFERRED edges - model-reasoned connections that need verification._
- **Are the 5 inferred relationships involving `apiFetch()` (e.g. with `loadMembers()` and `handleSubmit()`) actually correct?**
  _`apiFetch()` has 5 INFERRED edges - model-reasoned connections that need verification._
- **Are the 4 inferred relationships involving `loadData()` (e.g. with `parseFamilyData()` and `fetchPlatformMembers()`) actually correct?**
  _`loadData()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **Are the 2 inferred relationships involving `handleSubmit()` (e.g. with `updatePlatformMember()` and `createPlatformMember()`) actually correct?**
  _`handleSubmit()` has 2 INFERRED edges - model-reasoned connections that need verification._