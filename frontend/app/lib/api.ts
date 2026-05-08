import { supabase } from './supabaseClient';

/**
 * All API routes are now Next.js API Routes co-located on the same domain.
 * We use relative paths (/api/...) which work on both localhost and Vercel.
 */
const API_BASE = '/api';

// ─── Core fetch helpers ───────────────────────────────────────────────────────

/**
 * Helper to fetch data from authenticated API endpoints.
 * Automatically attaches 'Authorization: Bearer <token>' from the current Supabase session.
 */
export async function apiFetch(endpoint: string, options: RequestInit = {}) {
    const { data: { session } } = await supabase.auth.getSession();
    const token = session?.access_token;

    const headers: HeadersInit = {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        ...(options.headers as Record<string, string> || {}),
    };

    const response = await fetch(`${API_BASE}${endpoint}`, {
        ...options,
        headers,
    });

    if (!response.ok) {
        if (response.status === 401) {
            console.warn('Authentication invalid. Signing out...');
            await supabase.auth.signOut();
            if (typeof window !== 'undefined') {
                window.location.href = '/auth';
            }
        }

        const text = await response.text();
        console.error('API ERROR:', endpoint, text);
        throw new Error(text || `API Error: ${response.status}`);
    }

    return response.json();
}

/**
 * Helper specifically for Admin API endpoints.
 * Prefixes with /admin and handles auth automatically.
 */
export async function fetchAdminAPI(endpoint: string, options: RequestInit = {}) {
    const adminEndpoint = endpoint.startsWith('/admin') ? endpoint : `/admin${endpoint}`;
    return apiFetch(adminEndpoint, options);
}

/**
 * Helper for public API endpoints that don't require authentication.
 */
export async function fetchPublicAPI(endpoint: string, options: RequestInit = {}) {
    const response = await fetch(`${API_BASE}${endpoint}`, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...(options.headers as Record<string, string> || {}),
        },
    });

    if (!response.ok) {
        let errorMessage = `API Error: ${response.status}`;
        try {
            const errorData = await response.json();
            if (errorData.error) errorMessage = errorData.error;
        } catch (_) { }
        throw new Error(errorMessage);
    }

    return response.json();
}

// ─── Stories API helpers ──────────────────────────────────────────────────────

export async function fetchStories() {
    return fetchPublicAPI('/stories');
}

export async function fetchStory(id: string) {
    return fetchPublicAPI(`/stories/${id}`);
}

export async function createStory(data: any) {
    return fetchAdminAPI('/stories', {
        method: 'POST',
        body: JSON.stringify(data),
    });
}

export async function updateStory(id: string, data: any) {
    return fetchAdminAPI(`/stories/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
    });
}

export async function deleteStory(id: string) {
    return fetchAdminAPI(`/stories/${id}`, {
        method: 'DELETE',
    });
}

export async function uploadStoryImage(storyId: string, imageData: any) {
    return fetchAdminAPI(`/stories/${storyId}/images`, {
        method: 'POST',
        body: JSON.stringify(imageData),
    });
}

// ─── Search API ───────────────────────────────────────────────────────────────

/**
 * Unified Search API — public endpoint, no auth required.
 */
export async function fetchSearch(query: string) {
    if (!query.trim()) {
        return { members: [], stories: [], photos: [] };
    }
    return fetchPublicAPI(`/search?q=${encodeURIComponent(query)}`);
}

// ─── Notification API helpers (Admin only) ────────────────────────────────────

export interface Notification {
    id: string;
    type: 'guest_signup' | 'story_submission' | 'media_upload';
    title: string;
    message: string;
    metadata: Record<string, any> | null;
    is_read: boolean;
    created_at: string;
}

export interface NotificationsResponse {
    notifications: Notification[];
    pagination: {
        total: number;
        unread: number;
        limit: number;
        offset: number;
    };
}

export async function fetchNotifications(options: {
    limit?: number;
    offset?: number;
    unreadOnly?: boolean;
} = {}): Promise<NotificationsResponse> {
    const params = new URLSearchParams();
    if (options.limit) params.set('limit', String(options.limit));
    if (options.offset) params.set('offset', String(options.offset));
    if (options.unreadOnly) params.set('unread_only', 'true');

    const queryString = params.toString();
    return fetchAdminAPI(`/notifications${queryString ? `?${queryString}` : ''}`);
}

export async function markNotificationRead(id: string): Promise<{ success: boolean }> {
    return fetchAdminAPI(`/notifications/${id}/read`, { method: 'POST' });
}

export async function markAllNotificationsRead(): Promise<{ success: boolean; updated: number }> {
    return fetchAdminAPI('/notifications/read-all', { method: 'POST' });
}

// ─── Profile API helpers ──────────────────────────────────────────────────────

export async function fetchProfile(memberId: string) {
    return apiFetch(`/profile/${memberId}`);
}

export async function updateProfile(memberId: string, data: any) {
    return fetchAdminAPI(`/profile/${memberId}`, {
        method: 'PUT',
        body: JSON.stringify(data),
    });
}

// ─── Post API helpers ─────────────────────────────────────────────────────────

export async function fetchMemberPosts(memberId: string, params: any = {}) {
    const query = new URLSearchParams(params).toString();
    const suffix = query ? `?${query}` : '';
    return apiFetch(`/profile/${memberId}/posts${suffix}`);
}

export async function createMemberPost(memberId: string, data: any) {
    return fetchAdminAPI(`/profile/${memberId}/posts`, {
        method: 'POST',
        body: JSON.stringify(data),
    });
}

export async function deleteMemberPost(postId: string) {
    return fetchAdminAPI(`/posts/${postId}`, {
        method: 'DELETE',
    });
}

export async function reactToPost(postId: string, type: 'like' | 'respect') {
    return apiFetch(`/posts/${postId}/react`, {
        method: 'POST',
        body: JSON.stringify({ type }),
    });
}

// ─── Feed API ─────────────────────────────────────────────────────────────────

export async function fetchActivityFeed(params: any = {}) {
    const query = new URLSearchParams(params).toString();
    const suffix = query ? `?${query}` : '';
    return apiFetch(`/feed${suffix}`);
}

// ─── Comment API ──────────────────────────────────────────────────────────────

export async function fetchPostComments(postId: string) {
    return apiFetch(`/posts/${postId}/comments`);
}

export async function addPostComment(postId: string, data: { author_name: string; content: string; author_platform_member_id?: string }) {
    return apiFetch(`/posts/${postId}/comments`, {
        method: 'POST',
        body: JSON.stringify(data),
    });
}

export async function deleteComment(commentId: string) {
    return fetchAdminAPI(`/comments/${commentId}`, {
        method: 'DELETE',
    });
}

// ─── Platform Members API ─────────────────────────────────────────────────────

export async function fetchPlatformMembers() {
    return fetchAdminAPI('/platform-members');
}

export async function createPlatformMember(data: any) {
    return fetchAdminAPI('/platform-members', {
        method: 'POST',
        body: JSON.stringify(data),
    });
}

export async function updatePlatformMember(id: string, data: any) {
    return fetchAdminAPI(`/platform-members/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
    });
}

export async function deletePlatformMember(id: string) {
    return fetchAdminAPI(`/platform-members/${id}`, {
        method: 'DELETE',
    });
}
