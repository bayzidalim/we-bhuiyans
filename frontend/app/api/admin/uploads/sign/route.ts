/**
 * POST /api/admin/uploads/sign
 * Generates a Cloudinary signed upload signature.
 *
 * The browser uses this signature to upload directly to Cloudinary —
 * the binary file never passes through Vercel, and the API secret stays server-side.
 *
 * Flow:
 *  1. Browser calls POST /api/admin/uploads/sign   → gets { signature, timestamp, api_key, cloud_name, folder }
 *  2. Browser POSTs file directly to Cloudinary API → gets { public_id, secure_url, ... }
 *  3. Browser calls POST /api/admin/photos           → saves metadata to Supabase
 *
 * Replaces: backend/src/routes/uploads.js
 */

import { NextResponse } from 'next/server';
import { requireAdmin, serverError } from '@/app/lib/authHelpers';
import crypto from 'crypto';

// Parse CLOUDINARY_URL: cloudinary://api_key:api_secret@cloud_name
function parseCloudinaryUrl(url: string) {
  const match = url.match(/^cloudinary:\/\/([^:]+):([^@]+)@(.+)$/);
  if (!match) throw new Error('Invalid CLOUDINARY_URL format');
  return { api_key: match[1], api_secret: match[2], cloud_name: match[3] };
}

export async function POST(request: Request) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;

  const cloudinaryUrl = process.env.CLOUDINARY_URL;
  if (!cloudinaryUrl) {
    return serverError('CLOUDINARY_URL is not configured');
  }

  let api_key: string, api_secret: string, cloud_name: string;
  try {
    ({ api_key, api_secret, cloud_name } = parseCloudinaryUrl(cloudinaryUrl));
  } catch {
    return serverError('Invalid Cloudinary configuration');
  }

  const folder = 'we-bhuiyans';
  const timestamp = Math.round(Date.now() / 1000);

  // Build the string to sign — params must be alphabetically sorted
  const paramsToSign = `folder=${folder}&timestamp=${timestamp}`;
  const signature = crypto
    .createHash('sha256')
    .update(paramsToSign + api_secret)
    .digest('hex');

  return NextResponse.json({
    signature,
    timestamp,
    api_key,
    cloud_name,
    folder,
  });
}
