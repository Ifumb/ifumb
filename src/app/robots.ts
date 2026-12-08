import type { MetadataRoute } from 'next'
import { appBaseUrl } from '@/infrastructure/config/app-url'

/**
 * Keeps crawlers out of the API, signed-in areas and password reset links, and out of the login
 * and register variants: each `?redirect=` value is a distinct URL and the two pages link to each
 * other, so a crawler can loop on them endlessly. The bare `/login` and `/register` stay indexable.
 */
const PRIVATE_PATHS = [
  '/api/',
  '/dashboard',
  '/account',
  '/reset-password',
  '/forgot-password',
  '/login?',
  '/register?',
]

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: PRIVATE_PATHS },
    sitemap: new URL('/sitemap.xml', appBaseUrl()).toString(),
  }
}
