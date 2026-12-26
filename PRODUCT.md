# Product

<!-- impeccable:product-schema 1 -->

## Platform

Static Next.js export (`next-daylight/`, built into `dist/` and deployed on Vercel) paired with two standalone WebGL2 browser previews and a Cloudflare Worker reader desk.

## Users

Readers of political satire and thrillers, book clubs, journalists, reviewers, podcasters, gaming press, and curious readers discovering Dillon Mohr's *The Ironic Ineptocracy*.

## Product Purpose

The site is the public archive for *The Ironic Ineptocracy*. It lets a first-time visitor experience the novel's premise, characters, political research, and playable world in minutes without creating an account or hitting a paywall.

## Core Surfaces

- **Home (`/`):** Seven-beat scroll introduction to Darnell Covington, Dijon Garnier, and the novel's premise, followed by cast files, dispatches, playable previews, and reading paths.
- **Two Playable Worlds (`/play/`):** *The Long Way South* (Virginia) and *Two Fronts* (Overseas), two free 25-minute browser stories with local browser saves and zero external network calls.
- **Today's Correction (`/correction/`):** A one-minute daily archival fact-checking game built from 30 verified sentences across the six sourced Public Record dispatches, with local browser streak tracking, primary citations, and a spoiler-free plain-text share card.
- **Dispatches (`/dispatches/`):** Eighteen essays covering craft, satire, and six heavily cited Public Record essays enhanced with interactive semantic SVG/HTML data figures (SAT 1600 rarity, CPI Four Minute Men speeches, Mississippi's 145-year Senate gap, Medicaid prior authorization denials vs non-appeal rates, campaign money after *Buckley v. Valeo*, and four-state neural data privacy laws).
- **Character Files (`/characters/`):** Ten spoiler-safe subject dossiers with measured-depth portraits and FAQs.
- **The Garnier Dossier (`/dossier/`):** A free seven-page in-world file on billionaire Dijon Garnier, readable directly on the page.
- **Letters (`/newsletter/`), Press Room (`/press/`), Book (`/book/`), Excerpts (`/read/`), Glossary (`/glossary/`), Themes (`/themes/`), World (`/world/`), Reader Guide (`/reader-guide/`), Gallery (`/gallery/`), FAQ (`/faq/`), and Author (`/author/`).**

## Capabilities and Constraints

- Maintain strict Tier-1 spoiler safety across all public prose, metadata, JSON-LD, and `llms.txt` (zero late-plot disclosures, zero living politicians/parties/billionaires in book copy).
- Keep the author's house voice: plain English, concise sentences, zero em dashes, zero en dashes, zero buzzwords, zero fabricated numbers, and zero Momentum or client references.
- Separate distinct empirical studies explicitly (for example, KFF's August 2026 analysis of 2025 Medicaid prior authorization disclosures is never chained with the July 2023 HHS OIG audit).
- Keep all interactive surfaces WCAG AA accessible, keyboard operable, and `prefers-reduced-motion` safe.
- Preserve clean JSON-LD `@graph` coverage (`WebSite`, `Book`, `VideoGame`, `ProfilePage`, `Article`, `CollectionPage`, `FAQPage`, `BreadcrumbList`), dynamic sitemap generation (`dist/sitemap.xml`), `feed.xml`, `llms.txt`, and IndexNow submission from the generated export.

## Product Principles

- Give the reader something real to read, check, or play on the first screen.
- Every sourced political essay carries primary citations, a direct quotable answer, and an interactive figure that clarifies the scale without heavy scripts.
- Every route links naturally to the next meaningful step: reading an excerpt, spotting a correction, playing a world, or subscribing to letters from Dillon.
