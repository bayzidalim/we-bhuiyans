/**
 * Cache invalidation helpers for the publicly cached pages.
 *
 * Public pages are statically regenerated (`revalidate = 300`) and the hottest
 * queries are wrapped in `unstable_cache`, so without a purge an admin edit
 * would take up to 5 minutes to appear on the public site. Admin mutation
 * routes call the matching helper after a successful write so edits show up
 * immediately while regular visitors keep getting CDN-cached HTML.
 *
 * Pages that read `searchParams` (`/stories`, `/calendar`) also depend on a
 * tagged `unstable_cache` entry, which is purged with `revalidateTag`.
 */

import { revalidatePath, revalidateTag } from 'next/cache';

/** Events feed the timeline, the calendar and the dashboard, plus people pages. */
export function revalidateEvents() {
    revalidateTag('events', 'max');
    revalidatePath('/');
    revalidatePath('/dashboard');
    revalidatePath('/timeline');
    revalidatePath('/calendar');
    revalidatePath('/people/[id]', 'page');
}

/** Recipes feed the recipe list/detail pages and the ancestor profiles. */
export function revalidateRecipes() {
    revalidatePath('/recipes');
    revalidatePath('/recipes/[id]', 'page');
    revalidatePath('/people/[id]', 'page');
}

/** Member edits feed the dashboard, ancestor profiles and the rich profiles. */
export function revalidateMembers() {
    revalidatePath('/dashboard');
    revalidatePath('/people/[id]', 'page');
}

/** Photos and albums feed the gallery list/detail pages and the dashboard. */
export function revalidateMedia() {
    revalidatePath('/media');
    revalidatePath('/media/albums/[id]', 'page');
    revalidatePath('/dashboard');
}

/** Stories feed the stories list/detail pages and the dashboard. */
export function revalidateStories() {
    revalidateTag('stories', 'max');
    revalidatePath('/stories');
    revalidatePath('/stories/[id]', 'page');
    revalidatePath('/dashboard');
}
