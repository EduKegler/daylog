/**
 * Public origin used in metadata, robots.txt and sitemap.xml.
 * Fixed in production builds so a missing or wrong env var can't publish localhost.
 * Login doesn't use this: Auth.js resolves its own URL.
 */
export const SITE_URL =
  process.env.NODE_ENV === "production"
    ? "https://daylog.kegler.dev"
    : "http://localhost:3000";
