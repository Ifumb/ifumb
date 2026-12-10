/**
 * The phone layout, for code that must choose in JavaScript what CSS chooses with the `phone`
 * variant. reason: a media query cannot be shared between CSS and TypeScript; keep this one equal
 * to `@custom-variant phone` in `globals.css`.
 */
export const PHONE_MEDIA_QUERY = '(width < 48rem), (height < 31.25rem)'
