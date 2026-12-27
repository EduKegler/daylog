import { SITE_URL } from "@/lib/site";
import { copy } from "./copy";

const url = `${SITE_URL}/`;

/**
 * What search engines read about Daylog on the landing page (schema.org).
 * Only put here what the page itself says. The price is 0 because `hero.note`
 * says it's free.
 */
export const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      name: copy.name,
      url,
    },
    {
      "@type": "WebApplication",
      name: copy.name,
      url,
      description: copy.meta.description,
      applicationCategory: "ProductivityApplication",
      inLanguage: "en",
      image: `${SITE_URL}/opengraph-image`,
      offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
    },
  ],
};

/** JSON for a script tag. Escapes "<" so no text can close the tag. */
export function toJsonLd(data: object): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
