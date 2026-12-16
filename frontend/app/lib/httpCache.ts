/**
 * Cache-Control header values for public, unauthenticated GET responses.
 *
 * Vercel's CDN honours `s-maxage` on function responses, so repeat requests for
 * the same URL are answered from the edge without invoking the function (and
 * without a ~250ms round trip to Supabase in ap-south-1).
 * `stale-while-revalidate` lets the edge serve a stale copy while refreshing.
 */

/** Lists / collections — short TTL so new content shows up quickly. */
export const PUBLIC_LIST_CACHE = 'public, s-maxage=60, stale-while-revalidate=300';

/** Single-resource endpoints — content changes rarely. */
export const PUBLIC_ITEM_CACHE = 'public, s-maxage=300, stale-while-revalidate=600';
