---
name: The Ironic Ineptocracy
description: An editorial public-archive interface for Dillon Mohr's dark political satire
colors:
  daylight-paper: "#f2eee5"
  daylight-tint: "#e4ded2"
  daylight-text: "#191b1c"
  daylight-body: "#302e2a"
  daylight-fade: "#655b51"
  daylight-accent: "#852518"
  dusk-paper: "#0a131a"
  dusk-tint: "#101f28"
  dusk-desk: "#15232b"
  dusk-text: "#f6f3ec"
  dusk-body: "#d3d9db"
  dusk-fade: "#b9c6ca"
  dusk-accent: "#efbc80"
  midnight-paper: "#060c13"
  midnight-desk: "#111824"
  midnight-text: "#faf7ee"
  gold: "#f2ca91"
  red: "#aa3221"
typography:
  display:
    fontFamily: "Bodoni Moda Variable, Didot, Georgia, serif"
    fontWeight: 420
    lineHeight: 1.02
    letterSpacing: "-0.055em"
  ui:
    fontFamily: "Inter Tight Variable, Arial, sans-serif"
    fontWeight: 430
    lineHeight: 1.65
  prose:
    fontFamily: "Georgia, Times New Roman, serif"
    fontWeight: 400
    lineHeight: 1.73
  label:
    fontFamily: "IBM Plex Mono, monospace"
    fontSize: "0.72rem"
    fontWeight: 500
    lineHeight: 1.55
    letterSpacing: "0.14em"
spacing:
  shellMax: "1480px"
  proseMax: "720px"
  headerHeight: "84px"
  minTarget: "44px"
---

# Design System: The Ironic Ineptocracy

## Overview

**Creative North Star: "Daylight Public Archive"**

The live site (`next-daylight/`, exported statically to `dist/`) behaves like an editorial print dossier paired with an investigative reading room. Instead of loud tabloid banners, novelty flag textures, or heavy Impact headlines, authority comes from quiet Bodoni Moda display typography, Georgia long-form reading columns, IBM Plex Mono file labels, measured-depth photography, and primary-source evidence.

Every route adapts smoothly across three reading modes (`daylight`, `dusk`, and `midnight`), with warm bone paper as the daytime default on the homepage and reader-controlled lighting in the header.

## Color & Contrast

- **Daylight mode:** Bone paper (`#f2eee5`), warm tint (`#e4ded2`), ink text (`#191b1c`), charcoal body (`#302e2a`), archival crimson accent (`#852518`), muted bronze gold (`#b87400` / `#e9ba7f`).
- **Dusk mode:** Deep slate paper (`#0a131a`), layered desk surfaces (`#101f28`, `#15232b`), cream text (`#f6f3ec`), warm amber accent (`#efbc80`).
- **Midnight mode:** Deep navy-black (`#060c13`), crisp warm off-white text (`#faf7ee`), gold accent (`#edbd86`).
- All text, controls, SVG figures, and interactive states maintain WCAG AA contrast and never rely on color alone to convey meaning.

## Typography

- **Display / Headings:** `Bodoni Moda Variable` (with `Instrument Serif` / `Georgia` fallback), tight optical tracking, editorial italics for emphasis.
- **UI / Navigation / Data Controls:** `Inter Tight Variable` (with `Plus Jakarta Sans` fallback), clean 16px+ form controls and 44px minimum touch targets.
- **Long-Form Essay Prose:** `Georgia`, constrained to `720px` reading width (`~65ch`) with generous line-height (`1.73`).
- **Metadata / Folios / Citations:** `IBM Plex Mono`, uppercase tracked eyebrows, record numbers, and statistical readouts.

## Motion, Depth & Performance

- **Measured-depth photography (`Depth.tsx` + `depth.ts`):** Shared single WebGL2 context renders subtle pointer and scroll parallax onto 2D canvases and automatically sleeps `requestAnimationFrame` once visible frames settle, burning zero CPU while idle.
- **Motion safety:** Every visual animation opts in inside `@media (prefers-reduced-motion: no-preference)`. Under `prefers-reduced-motion: reduce`, photographs remain crisp static prints, interactive cards remain fully legible, and scroll choreography degrades gracefully.
- **Semantic data figures (`EssayFigure.tsx`):** The six sourced Public Record dispatches include lightweight semantic SVG and HTML figures (dot fields, timelines, separated study grids, proportional scale bars, and container-queried responsive matrices) with zero heavy charting libraries or canvas overhead.

## Core Components

- **Masthead & Index Dialog (`Chrome.tsx`):** Clean five-link primary bar, lighting switcher, and native `<dialog>` index listing every archive route.
- **Today's Correction Desk (`CorrectionDesk.tsx`):** Proofreader sheet with four keyboard-accessible phrase buttons, polite `aria-live` feedback, strikethrough-to-record diff reveal, primary citation, spoiler-free plain-text result card with Invoker Command copy button, localStorage streak, and filterable 30-file archive.
- **Playable Worlds (`Worlds.tsx`):** Two standalone WebGL2 interactive previews launched in a native full-viewport `<dialog>`, isolated from external network calls.
- **Answer Briefs & FAQs (`Long.tsx`):** Concise quotable answers paired with native `<details>` disclosures and matching JSON-LD `@graph` markup.

## Do's and Don'ts

### Do

- Keep typography editorial, calm, and legible across daylight, dusk, and midnight modes.
- Back every political claim and figure with visible primary citations and semantic HTML alternatives.
- Maintain WCAG AA contrast, visible `:focus-visible` outlines, and 44px minimum hit targets.

### Don't

- Do not revive legacy Impact display lettering, novelty American flag text textures, or dark-only tabloid chrome.
- Do not use em dashes, en dashes, emojis, marketing buzzwords, or unverified claims.
- Do not run continuous idle `requestAnimationFrame` loops or ship third-party trackers.
