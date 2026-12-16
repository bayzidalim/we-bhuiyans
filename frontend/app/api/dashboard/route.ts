/**
 * GET /api/dashboard — aggregated stats for the public dashboard
 *
 * Thin wrapper around getDashboardData() so the server-rendered /dashboard
 * page and this API route share one implementation.
 */

import { NextResponse } from 'next/server';
import { getDashboardData } from '@/app/lib/dashboardData';
import { serverError } from '@/app/lib/authHelpers';

export async function GET() {
    try {
        const response = await getDashboardData();
        return NextResponse.json(response);
    } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        return serverError('Dashboard fetch failed', message);
    }
}
