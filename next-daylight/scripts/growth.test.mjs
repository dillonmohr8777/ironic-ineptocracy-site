import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const app = fileURLToPath(new URL("../", import.meta.url));

const readApp = (rel) => readFile(new URL("../" + rel, import.meta.url), "utf8");
const readRoot = (rel) => readFile(new URL("../../" + rel, import.meta.url), "utf8");

test("corrections.ts defines 30 verified puzzles grounded in the 6 Public Record essays", async () => {
  const [src, dispatchesRaw] = await Promise.all([
    readApp("src/lib/corrections.ts"),
    readApp("src/lib/dispatches.json"),
  ]);
  const dispatches = JSON.parse(dispatchesRaw);
  const bySlug = new Map(dispatches.map((d) => [d.slug, d]));

  // Verify house style constraints on corrections.ts
  assert.doesNotMatch(src, /[\u2013\u2014]/, "corrections.ts must not contain em or en dashes");
  assert.doesNotMatch(
    src,
    /\b(unlock|elevate|game-changer|delve|tapestry|testament|resonate|buckle up|bestseller|pre-order|coming soon)\b/i,
    "corrections.ts must not contain buzzwords",
  );
  assert.doesNotMatch(
    src,
    /\b(Trump|Musk|Biden|Harris|Vance|Bezos|Zuckerberg|Thiel|Obama|Pelosi|McConnell|Republicans?|Democrats?|MAGA)\b/,
    "corrections.ts must not name living politicians, parties, or billionaires",
  );
  assert.doesNotMatch(
    src,
    /jerusalem|mamilla|malaga|málaga|keshet|submarine|cannibal|exoskeleton|invisib|internment|orange county|headbutt|belarus|fort benning|valkyrie|first pitch/i,
    "corrections.ts must not contain late-plot spoilers",
  );

  // Extract puzzle records via TypeScript strip-compatible dynamic check using esbuild bundled eval
  const esbuild = await import("esbuild");
  const built = await esbuild.build({
    entryPoints: [app + "src/lib/corrections.ts"],
    bundle: true,
    write: false,
    format: "esm",
  });
  const modUrl = "data:text/javascript;base64," + Buffer.from(built.outputFiles[0].text).toString("base64");
  const mod = await import(modUrl);

  assert.equal(mod.PUZZLES.length, 30, "expected exactly 30 daily correction puzzles");

  const countsByEssay = new Map();
  const seenIds = new Set();
  for (const p of mod.PUZZLES) {
    assert.ok(!seenIds.has(p.id), `duplicate puzzle id ${p.id}`);
    seenIds.add(p.id);
    assert.equal(p.segments.length, 4, `puzzle ${p.id} must have 4 segments`);
    assert.ok([0, 1, 2, 3].includes(p.alteredIndex), `puzzle ${p.id} invalid alteredIndex`);
    assert.notEqual(
      p.segments[p.alteredIndex],
      p.correctedSegment,
      `puzzle ${p.id} altered segment must differ from correctedSegment`,
    );
    assert.ok(
      p.segments[p.alteredIndex].includes(p.alteredSpan),
      `puzzle ${p.id} alteredSpan must appear inside altered segment`,
    );

    const essay = bySlug.get(p.essaySlug);
    assert.ok(essay, `puzzle ${p.id} unknown essaySlug ${p.essaySlug}`);
    assert.equal(essay.category, "Public Record", `puzzle ${p.id} must belong to a Public Record essay`);
    const validUrls = new Set((essay.sources || []).map((s) => s.url));
    assert.ok(
      validUrls.has(p.sourceUrl),
      `puzzle ${p.id} sourceUrl not found in ${p.essaySlug} sources: ${p.sourceUrl}`,
    );

    countsByEssay.set(p.essaySlug, (countsByEssay.get(p.essaySlug) || 0) + 1);

    // Verify share card is spoiler-free, emoji-free, and dash-free
    const card = mod.buildShareCard(p, 1, true, 3, 5);
    assert.doesNotMatch(card, /[\u2013\u2014]/, "share card must not contain em/en dashes");
    assert.doesNotMatch(card, /\p{Extended_Pictographic}/u, "share card must not contain emojis");
    assert.ok(!card.includes(p.alteredSpan), `share card leaked alteredSpan for puzzle ${p.id}`);
    assert.ok(!card.includes(p.correctedSegment), `share card leaked correctedSegment for puzzle ${p.id}`);
    assert.ok(card.includes("https://ironicineptocracy.com/correction/"));
  }

  assert.equal(countsByEssay.size, 6, "puzzles must span all 6 Public Record essays");
  for (const [slug, count] of countsByEssay) {
    assert.equal(count, 5, `expected 5 puzzles for ${slug}, got ${count}`);
  }

  // Deterministic UTC daily index & consecutive streak checks
  assert.equal(mod.dailyPuzzleIndex(new Date("2026-12-26T05:00:00Z")), 0);
  assert.equal(mod.dailyPuzzleIndex(new Date("2026-12-27T00:01:00Z")), 1);
  assert.equal(mod.dailyPuzzleIndex(new Date("2027-01-25T12:00:00Z")), 0); // 30 days later wraps cleanly
  assert.equal(mod.isConsecutiveDay("2026-12-26", "2026-12-27"), true);
  assert.equal(mod.isConsecutiveDay("2026-12-31", "2027-01-01"), true);
  assert.equal(mod.isConsecutiveDay("2026-12-26", "2026-12-28"), false);
  assert.equal(mod.isConsecutiveDay("2026-12-26", "2026-12-26"), false);

  // Day 31 wrap-around: solving puzzle #1 on day 1 (2026-12-26) must NOT block day 31 (2027-01-25)
  let state = mod.EMPTY_PROGRESS;
  state = mod.applyCompletion(state, { puzzleId: 1, isToday: true, todayKey: "2026-12-26", won: true, tries: 1 });
  assert.equal(mod.effectiveStreak(state, "2026-12-26"), 1);
  assert.equal(mod.effectiveStreak(state, "2026-12-27"), 1);
  // Missing a day immediately drops displayed/shared streak to 0
  assert.equal(mod.effectiveStreak(state, "2026-12-28"), 0);
  // Pre-solving tomorrow's puzzle (#2) from the archive must NOT block next-day daily credit
  state = mod.applyCompletion(state, { puzzleId: 2, isToday: false, todayKey: "2026-12-26", won: true, tries: 2 });
  assert.equal(mod.dailyRecordForDate(state, "2026-12-27", 2), null);
  state = mod.applyCompletion(state, { puzzleId: 2, isToday: true, todayKey: "2026-12-27", won: true, tries: 1 });
  assert.equal(mod.effectiveStreak(state, "2026-12-27"), 2);
  // Simulate a 30-day streak ending 2027-01-24, then wrapping back to puzzle #1 on 2027-01-25 (Day 31)
  const day30State = { ...state, streak: 30, bestStreak: 30, lastDailyDate: "2027-01-24" };
  assert.equal(mod.dailyPuzzleIndex(new Date("2027-01-25T12:00:00Z")), 0); // puzzle #1 again
  assert.equal(mod.dailyRecordForDate(day30State, "2027-01-25", 1), null, "Day 31 puzzle #1 must load fresh");
  const day31State = mod.applyCompletion(day30State, {
    puzzleId: 1,
    isToday: true,
    todayKey: "2027-01-25",
    won: true,
    tries: 1,
  });
  assert.equal(mod.effectiveStreak(day31State, "2027-01-25"), 31, "Day 31 completion must advance streak to 31");
  assert.ok(mod.dailyRecordForDate(day31State, "2027-01-25", 1), "Day 31 completion recorded by date");
});

test("depth.ts sleeps once settled and removes continuous idle sine loop", async () => {
  const depthSrc = await readApp("src/lib/depth.ts");
  assert.ok(depthSrc.includes("SETTLE_EPS"), "depth.ts must define a settle threshold");
  assert.ok(depthSrc.includes("i.dirty=false"), "depth.ts must clear dirty flag once settled");
  assert.ok(depthSrc.includes("window.addEventListener('scroll'"), "depth.ts must wake on passive scroll");
  assert.ok(depthSrc.includes("window.addEventListener('resize'"), "depth.ts must wake on passive resize");
  assert.doesNotMatch(depthSrc, /Math\.sin\(/, "depth.ts must not run continuous idle sine oscillation");
});

test("EssayFigure.tsx covers all 6 political essays cleanly with zero dashes and separated Medicaid studies", async () => {
  const figSrc = await readApp("src/components/EssayFigure.tsx");
  assert.doesNotMatch(figSrc, /[\u2013\u2014]/, "EssayFigure.tsx must not contain em/en dashes");
  for (const slug of [
    "the-perfect-score-sat-1600-admissions-2026",
    "how-a-war-gets-sold-committee-on-public-information",
    "mississippi-senate-gap-since-1881",
    "when-medicaid-says-no-prior-authorization",
    "what-money-may-buy-buckley-to-2026",
    "who-owns-a-thought-neural-data-privacy-laws",
  ]) {
    assert.ok(figSrc.includes(`"${slug}"`), `EssayFigure.tsx missing figure for ${slug}`);
  }
  assert.ok(figSrc.includes("2,829"), "SAT figure must represent 2,829 dots");
  assert.ok(figSrc.includes("755,190") && figSrc.includes("5.7 years"), "War PR figure must show 755,190 talks = 5.7 years");
  assert.ok(figSrc.includes("1870 to 2027") && figSrc.includes("January 3, 2027"), "Mississippi timeline must span 1870 to 2027");
  assert.ok(figSrc.includes("Do not chain") && figSrc.includes("Study A") && figSrc.includes("Study B"), "Medicaid figure must strictly separate studies");
  assert.ok(figSrc.includes("$3,500") && figSrc.includes("$4.4 billion"), "Campaign money figure must compare $3,500 vs $4.4 billion");
  assert.ok(figSrc.includes("Colorado") && figSrc.includes("California") && figSrc.includes("Montana") && figSrc.includes("Connecticut"), "Neural figure must include all 4 states");
});

test("DESIGN.md and PRODUCT.md reflect the daylight archive and drop legacy Impact/flag directives", async () => {
  for (const doc of ["DESIGN.md", "PRODUCT.md"]) {
    const text = await readRoot(doc);
    assert.doesNotMatch(text, /[\u2013\u2014]/, `${doc} must not contain em/en dashes`);
    assert.doesNotMatch(text, /The Living Flag Rule/i, `${doc} must not retain The Living Flag Rule`);
    assert.doesNotMatch(text, /Haettenschweiler|Arial Black/i, `${doc} must not retain old Impact font stack`);
  }
});

test("submit-indexnow.mjs reads generated sitemap, supports --dry-run, and fails closed on bad args", () => {
  const r = spawnSync("node", [root + "scripts/submit-indexnow.mjs", "--dry-run", "--sitemap", root + "sitemap.xml"], {
    encoding: "utf8",
  });
  assert.equal(r.status, 0, r.stderr);
  const parsed = JSON.parse(r.stdout.trim());
  assert.equal(parsed.dryRun, true);
  assert.ok(parsed.urlCount > 0);
  assert.equal(parsed.host, "ironicineptocracy.com");

  const missingArg = spawnSync("node", [root + "scripts/submit-indexnow.mjs", "--dry-run", "--sitemap"], {
    encoding: "utf8",
  });
  assert.notEqual(missingArg.status, 0, "--sitemap without value must fail closed");
});

test("CorrectionDesk.tsx and correction/page.tsx follow house style with zero dashes", async () => {
  for (const rel of ["src/components/CorrectionDesk.tsx", "src/app/correction/page.tsx"]) {
    const text = await readApp(rel);
    assert.doesNotMatch(text, /[\u2013\u2014]/, `${rel} must not contain em/en dashes`);
  }
});
