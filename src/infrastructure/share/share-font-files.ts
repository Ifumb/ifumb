/**
 * Where the share-card font files live, relative to the project root.
 * reason: kept apart from the loader, which is server-only, so `next.config.ts` can list the same
 * files for output tracing. The renderer reads WOFF but not WOFF2.
 */
export const SHARE_FONT_DIRECTORY = 'node_modules/@fontsource/source-serif-4/files'
