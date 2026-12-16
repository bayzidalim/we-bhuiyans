/**
 * GET /api/dashboard — aggregated stats for the public dashboard
 *
 * Thin wrapper around getDashboardData() so the server-rendered /dashboard
 * page and this API route share one implementation.
 */

import { NextResponse } from 'next/server';
import { getDashboardData } from '@/app/lib/dashboardData';
import { serverError } from '@/app/lib/authHelpers';

// Cache for 60s; allow the CDN to serve stale content for up to 5 minutes
// while revalidating in the background.
export const revalidate = 60;

export async function GET() {
    try {
        const response = await getDashboardData();
        return NextResponse.json(response, {
            headers: {
                'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
            },
        });
    } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        return serverError('Dashboard fetch failed', message);
    }
}
