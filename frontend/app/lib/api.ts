import { supabase } from './supabaseClient';
import { z } from 'zod';
import { Story, StoryImage, ActivityItem } from '../types/archive';

type QueryParams = Record<string, string | number | boolean | null | undefined>;

function toSearchParams(params: QueryParams) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
        if (value !== null && value !== undefined) searchParams.set(key, String(value));
    });
    return searchParams;
}

/**
 * All API routes are now Next.js API Routes co-located on the same domain.
 * We use relative paths (/api/...) which work on both localhost and Vercel.
 */
const API_BASE = '/api';

// ─── Input Validation Schemas ───────────────────────────────────────────────

export const StoryCreateSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  content: z.string().optional().nullable(),
  language: z.string().optional().nullable(),
  published: z.boolean().optional(),
});

export const StoryUpdateSchema = StoryCreateSchema.partial();

export const StoryImageSchema = z.object({
  public_id: z.string().min(1, 'Cloudinary public ID is required'),
  secure_url: z.string().url('Invalid URL'),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  caption: z.string().optional().nullable(),
});

export const ProfileUpdateSchema = z.object({
  bio: z.string().optional().nullable(),
  avatar_url: z.string().optional().nullable(),
  cover_url: z.string().optional().nullable(),
  visibility: z.enum(['public', 'family']).optional(),
});

export const PostCreateSchema = z.object({
  content: z.string().min(1, 'Content is required'),
  media_urls: z.array(z.string().url()).optional(),
  post_type: z.enum(['update', 'memory', 'announcement']).optional(),
});

export const PlatformMemberCreateSchema = z.object({
  auth_user_id: z.string().optional().nullable(),
  full_name: z.string().min(1, 'Full name is required'),
  role: z.string().optional(),
  email: z.string().email('Invalid email address'),
  status: z.string().optional(),
});

export const PlatformMemberUpdateSchema = PlatformMemberCreateSchema.partial().omit({ auth_user_id: true });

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
        let message = text || `API Error: ${response.status}`;
        try {
            const parsed = JSON.parse(text);
            message = parsed.error || parsed.message || parsed.details || message;
        } catch {
            // Keep the raw response text.
        }
        console.error('API ERROR:', endpoint, message);
        throw new Error(message);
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
        } catch { }
        throw new Error(errorMessage);
    }

    return response.json();
}

// ─── Stories API helpers ──────────────────────────────────────────────────────

export async function fetchStories(params: QueryParams = {}): Promise<Story[]> {
    const query = toSearchParams(params).toString();
    return fetchPublicAPI(`/stories${query ? `?${query}` : ''}`);
}

export async function fetchStory(id: string): Promise<Story> {
    return fetchPublicAPI(`/stories/${id}`);
}

export async function createStory(data: z.infer<typeof StoryCreateSchema>): Promise<Story> {
    const validated = StoryCreateSchema.parse(data);
    return apiFetch('/stories', {
        method: 'POST',
        body: JSON.stringify(validated),
    });
}

export async function updateStory(id: string, data: z.infer<typeof StoryUpdateSchema>): Promise<Story> {
    const validated = StoryUpdateSchema.parse(data);
    return apiFetch(`/stories/${id}`, {
        method: 'PUT',
        body: JSON.stringify(validated),
    });
}

export async function deleteStory(id: string): Promise<{ message: string; id: string }> {
    return apiFetch(`/stories/${id}`, {
        method: 'DELETE',
    });
}

export async function uploadStoryImage(storyId: string, imageData: z.infer<typeof StoryImageSchema>): Promise<StoryImage> {
    const validated = StoryImageSchema.parse(imageData);
    return apiFetch(`/stories/${storyId}/images`, {
        method: 'POST',
        body: JSON.stringify(validated),
    });
}

// ─── Search API ───────────────────────────────────────────────────────────────

export interface SearchResults {
    tree_people: Array<{
        id: string;
        full_name: string;
        birth_year?: number | null;
        death_year?: number | null;
    }>;
    social_members: Array<{
        id: string;
        full_name: string;
        role: string;
    }>;
    stories: Array<{
        id: string;
        title: string;
        excerpt: string;
        language?: string | null;
    }>;
    photos: Array<{
        id: string;
        secure_url: string;
        caption?: string | null;
    }>;
}

/**
 * Unified Search API — public endpoint, no auth required.
 */
export async function fetchSearch(query: string): Promise<SearchResults> {
    if (!query.trim()) {
        return { tree_people: [], social_members: [], stories: [], photos: [] };
    }
    return fetchPublicAPI(`/search?q=${encodeURIComponent(query)}`);
}

// ─── Notification API helpers (Admin only) ────────────────────────────────────

export interface Notification {
    id: string;
    type: 'guest_signup' | 'story_submission' | 'media_upload';
    title: string;
    message: string;
    metadata: Record<string, unknown> | null;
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

export async function updateProfile(memberId: string, data: z.infer<typeof ProfileUpdateSchema>) {
    const validated = ProfileUpdateSchema.parse(data);
    return fetchAdminAPI(`/profile/${memberId}`, {
        method: 'PUT',
        body: JSON.stringify(validated),
    });
}

// ─── Post API helpers ─────────────────────────────────────────────────────────

export async function fetchMemberPosts(memberId: string, params: QueryParams = {}) {
    const query = toSearchParams(params).toString();
    const suffix = query ? `?${query}` : '';
    return apiFetch(`/profile/${memberId}/posts${suffix}`);
}

export async function createMemberPost(memberId: string, data: z.infer<typeof PostCreateSchema>) {
    const validated = PostCreateSchema.parse(data);
    return fetchAdminAPI(`/profile/${memberId}/posts`, {
        method: 'POST',
        body: JSON.stringify(validated),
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

export async function fetchActivityFeed(params: QueryParams = {}): Promise<ActivityItem[]> {
    const query = toSearchParams(params).toString();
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

export async function createPlatformMember(data: z.infer<typeof PlatformMemberCreateSchema>) {
    const validated = PlatformMemberCreateSchema.parse(data);
    return fetchAdminAPI('/platform-members', {
        method: 'POST',
        body: JSON.stringify(validated),
    });
}

export async function updatePlatformMember(id: string, data: z.infer<typeof PlatformMemberUpdateSchema>) {
    const validated = PlatformMemberUpdateSchema.parse(data);
    return fetchAdminAPI(`/platform-members/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(validated),
    });
}

export async function deletePlatformMember(id: string) {
    return fetchAdminAPI(`/platform-members/${id}`, {
        method: 'DELETE',
    });
}
