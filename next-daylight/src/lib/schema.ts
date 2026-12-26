import {art} from './editorial';
import archive from "./archive.json";
import cast from "./profiles.json";
import { card, origin, site, summary } from "./publication";

export type Answer = { q: string; a: string };
type Entry = { name: string; path: string };
type Node = Record<string, unknown>;
export const graph = (...nodes: Node[]) => ({ "@context": "https://schema.org", "@graph": nodes });
export const topics = (names: string[]) => names.map(name => ({ "@type": "Thing", name }));
export const author = { "@type": "Person", "@id": `${origin}/#author`, name: archive.author, url: `${origin}/author/`, jobTitle: "Novelist" };
const authorRef = { "@id": `${origin}/#author` };
export const publisher = { "@type": "Organization", "@id": `${origin}/#archive`, name: archive.archive, url: `${origin}/` };
const websiteId = `${origin}/#website`;
export const bookId = `${origin}/#book`;
export const characterPath = (slug: string) => `/characters/${slug}/`;
export const characterRef = ({ name, slug }: { name: string; slug: string }) => ({
  "@type": "Person", "@id": origin + characterPath(slug) + "#person", name, url: origin + characterPath(slug),
});
export const website = {
  "@type": "WebSite", "@id": websiteId, name: archive.archive, url: `${origin}/`, inLanguage: "en-US",
  description: summary, publisher, about: { "@id": bookId },
};
export const book = {
  "@type": "Book", "@id": bookId, name: site, author: { ...author }, url: `${origin}/book/`, creativeWorkStatus: "In progress",
  description: archive.premise, inLanguage: "en-US", genre: archive.genres, keywords: archive.keywords,
  about: topics(archive.about), character: cast.map(characterRef), image: { "@type": "ImageObject", url: card.url, width: card.width, height: card.height, caption: card.alt },
};

// The page and its evidence use stable, distinct identifiers on every route.
export function breadcrumbs(path: string, ...trail: [name: string, path: string][]) {
  return {
    "@type": "BreadcrumbList", "@id": origin + path + "#breadcrumbs",
    itemListElement: [["Public archive", "/"], ...trail].map(([name, href], i) => ({
      "@type": "ListItem", position: i + 1, name, item: origin + href,
    })),
  };
}
export function faqPage(path: string, entries: readonly Answer[]) {
  return {
    "@type": "FAQPage", "@id": origin + path + "#faq", url: origin + path, inLanguage: "en-US",
    mainEntity: entries.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
  };
}
export function collection(path: string, name: string, description: string, entries: Entry[]) {
  const url = origin + path;
  const list = {
    "@type": "ItemList", "@id": url + "#list", numberOfItems: entries.length,
    itemListElement: entries.map((entry, i) => ({ "@type": "ListItem", position: i + 1, url: origin + entry.path, name: entry.name })),
  };
  const page = {
    "@type": "CollectionPage", "@id": url, url, name, description, isPartOf: { "@id": websiteId },
    mainEntity: { "@id": list["@id"] }, breadcrumb: { "@id": url + "#breadcrumbs" },
  };
  return graph(page, list, breadcrumbs(path, [name, path]));
}

/** Fictional people are not site users, so they get a plain WebPage and are marked as fiction. */
export function characterPage(c: { name: string; slug: string; role: string }, description: string, image: string) {
  const url = origin + characterPath(c.slug);
  return {
    "@type": "WebPage", "@id": url, url, name: `${c.name} | ${site}`, description, inLanguage: "en-US", isPartOf: { "@id": websiteId }, breadcrumb: { "@id": url + "#breadcrumbs" },
    mainEntity: {
      ...characterRef(c), additionalType: "https://www.wikidata.org/wiki/Q95074", description, jobTitle: c.role,
      disambiguatingDescription: `Fictional character in ${site} by ${archive.author}`, subjectOf: { "@id": bookId },
      image: { "@type": "ImageObject", url: origin + image, width: 960, height: 1200, caption: `Portrait of ${c.name}, a fictional character` },
    },
  };
}
export const authorPage = {
  "@type": "ProfilePage", "@id": `${origin}/author/#profile`, url: `${origin}/author/`, name: `${archive.author} | ${site}`, inLanguage: "en-US",
  isPartOf: { "@id": websiteId }, breadcrumb: { "@id": `${origin}/author/#breadcrumbs` },
  dateCreated: "2026-07-30T12:00:00Z", dateModified: "2026-12-26T12:00:00Z", mainEntity: authorRef,
};
export const bookRef = { "@id": bookId };
export function webPage(path: string, name: string, description: string) {
  const url = origin + path;
  return {
    "@type": "WebPage", "@id": url, url, name, description, inLanguage: "en-US",
    isPartOf: { "@id": websiteId }, about: bookRef, breadcrumb: { "@id": url + "#breadcrumbs" },
  };
}
export function videoGame(description: string) {
  const url = `${origin}/play/`;
  return {
    "@type": "VideoGame", "@id": `${url}#game`, name: site, url, description, inLanguage: "en-US",
    author: { ...author }, publisher, about: bookRef, isPartOf: { "@id": websiteId },
    breadcrumb: { "@id": `${url}#breadcrumbs` },
    playMode: "SinglePlayer", gamePlatform: "Web browser", genre: ["Political satire", "Interactive fiction"],
    image: { "@type": "ImageObject", url: `${origin}/playable/south.jpg`, width: 1440, height: 810, caption: "The road south in The Ironic Ineptocracy" },
    isAccessibleForFree: true,
  };
}
type Essay = { title: string; slug: string; description: string; category: string; words: number; published?: string; sources?: { title: string; publisher: string; url: string; date: string }[] };
export function article(e: Essay, modified: string) {
  const url = `${origin}/dispatches/${e.slug}/`;
  return {
    "@type": "Article", "@id": url + "#article", headline: e.title.slice(0, 110), author: { ...author }, publisher, url, mainEntityOfPage: url, description: e.description, image: [origin+'/scenes/'+art[e.slug]+'.webp'],
    articleSection: e.category, wordCount: e.words, inLanguage: "en-US", datePublished: e.published ?? "2026-07-30T12:00:00Z", dateModified: modified, isPartOf: { "@id": websiteId },
    ...(e.sources?.length ? { citation: e.sources.map(s => ({ "@type": "CreativeWork", name: s.title, url: s.url, publisher: { "@type": "Organization", name: s.publisher } })) } : {}),
  };
}
export function glossary(path: string, terms: { term: string; meaning: string }[]) {
  const set = origin + path + "#terms";
  return {
    "@type": "DefinedTermSet", "@id": set, name: "Words for who is in charge", url: origin + path,
    hasDefinedTerm: terms.map(t => ({ "@type": "DefinedTerm", "@id": `${origin}${path}#${t.term.toLowerCase()}`, name: t.term, description: t.meaning, inDefinedTermSet: { "@id": set } })),
  };
}
