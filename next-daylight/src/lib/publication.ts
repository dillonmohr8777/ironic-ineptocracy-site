import type { Metadata } from "next";
import archive from "./archive.json";

export const { origin, title: site } = archive;
export const homeTitle = `${site}, a dark political satire by ${archive.author}`;
export const summary = "A perfect SAT score, two Harvard roommates and a country run by the least capable people in it. Read excerpts, ten character files and the free Garnier Dossier.";
export const card = {
  url: `${origin}/images/social/case-017.png`, width: 1200, height: 630,
  alt: "The Ironic Ineptocracy: Darnell Covington in the rain",
};
export const published = "2026-07-30T12:00:00Z";
export const modified = "2026-12-26T12:00:00Z";

export function edition(path: string, title: string, description: string, article = false, keywords?: string[], image: typeof card = card): Metadata {
  const bare = title.replace(` | ${site}`, ""), branded = `${bare} | ${site}`;
  const full = path === "/" || branded.length > 65 ? bare : branded;
  const url = origin + path;
  return {
    title: { absolute: full }, description, keywords,
    robots: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
    alternates: { canonical: url, types: { "application/rss+xml": `${origin}/feed.xml` } },
    openGraph: {
      siteName: site, locale: "en_US", title: full, description, url, images: [image],
      ...(article ? { type: "article", authors: [archive.author], tags: keywords } : { type: "website" }),
    },
    twitter: { card: "summary_large_image", title: full, description, images: [image] },
  };
}
