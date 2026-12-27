import { beforeEach, describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

const { getOptionalUser, hasGuestList } = vi.hoisted(() => ({
  getOptionalUser: vi.fn(),
  hasGuestList: vi.fn(),
}));

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }));
vi.mock("@/lib/auth/session", () => ({ getOptionalUser }));
vi.mock("@/lib/guest/list", () => ({ hasGuestList }));
vi.mock("@/lib/tasks/generation", () => ({ getUserLocalDate: () => new Date(0) }));
vi.mock("../../nav-menu", () => ({ NavMenu: () => null }));
vi.mock("../../home-views", () => ({
  DashboardContent: () => null,
  LandingPage: () => null,
}));

import HomePage, { metadata } from "@/app/page";
import { SITE_URL } from "@/lib/site";
import { copy } from "../copy";
import { toJsonLd } from "../structured-data";

async function jsonLdBlocks() {
  const html = renderToStaticMarkup(await HomePage());
  return [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map(
    ([, json]) => JSON.parse(json),
  );
}

describe("structured data on /", () => {
  beforeEach(() => {
    getOptionalUser.mockResolvedValue(null);
    hasGuestList.mockResolvedValue(false);
  });

  it("describes the site and the app with the landing page's own words", async () => {
    expect(await jsonLdBlocks()).toEqual([
      {
        "@context": "https://schema.org",
        "@graph": [
          { "@type": "WebSite", name: copy.name, url: `${SITE_URL}/` },
          {
            "@type": "WebApplication",
            name: copy.name,
            url: `${SITE_URL}/`,
            description: metadata.description,
            applicationCategory: "ProductivityApplication",
            inLanguage: "en",
            image: `${SITE_URL}/opengraph-image`,
            offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
          },
        ],
      },
    ]);
  });

  it("only gives a price of 0 while the page says it's free", () => {
    expect(copy.hero.note).toContain("free");
  });

  it("stays out of the app, for accounts and for guests with a list", async () => {
    hasGuestList.mockResolvedValue(true);
    expect(await jsonLdBlocks()).toEqual([]);

    getOptionalUser.mockResolvedValue({ timezone: "America/Sao_Paulo" });
    expect(await jsonLdBlocks()).toEqual([]);
  });

  it("can't be closed early by its own text", () => {
    const json = toJsonLd({ name: "</script>" });
    expect(json).not.toContain("<");
    expect(JSON.parse(json)).toEqual({ name: "</script>" });
  });
});
