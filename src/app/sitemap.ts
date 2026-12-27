import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Update this date when what the landing page shows or says changes.
const LANDING_PAGE_CHANGED = "2026-12-26";

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: SITE_URL, lastModified: LANDING_PAGE_CHANGED }];
}
