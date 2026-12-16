'use client';

import Image, { ImageProps } from 'next/image';
import cloudinaryLoader from './cloudinaryLoader';

/**
 * `next/image`'s `loader` prop is a function, and functions cannot be passed
 * from a Server Component to a Client Component (prerendering / ISR fails with
 * "Functions cannot be passed directly to Client Components").
 *
 * Wrapping the loader here lets server pages render Cloudinary-optimised
 * images while only passing serializable props across the boundary.
 */
export default function CloudinaryImage(props: Omit<ImageProps, 'loader'>) {
  return <Image loader={cloudinaryLoader} {...props} />;
}
