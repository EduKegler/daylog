import { SITE_URL } from "@/lib/site";
import { copy } from "./copy";

/**
 * What search engines read about Daylog on the landing page (schema.org).
 * Only put here what the page itself says. There's no WebApplication because
 * Google requires a price for it and the page doesn't give one.
 */
export const structuredData = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: copy.name,
  url: `${SITE_URL}/`,
};

/** JSON for a script tag. Escapes "<" so no text can close the tag. */
export function toJsonLd(data: object): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
