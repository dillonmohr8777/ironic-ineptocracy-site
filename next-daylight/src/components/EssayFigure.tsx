"use client";

import { useId, useState } from "react";

/* 1. Perfect Score SAT (2,829 dots with 1 gold dot) */
function SatDotFigure() {
  const [mode, setMode] = useState<"perfect" | "topband">("perfect");
  const [spotlight, setSpotlight] = useState(true);
  const patternId = useId();
  const topPatternId = useId();

  // Exact geometry: 67 columns x 42 rows = 2,814 dots + 15 dots on row 43 = 2,829 dots total.
  // The 1 perfect score sits at column 47, row 26 (zero-indexed) inside the 2,829-dot field.
  // Top reporting band (1400 to 1600): 167,152 / 1,954,833 = 8.55% (reported as 9% by College Board),
  // which equals 242 of 2,829 dots (3 full rows of 67 = 201 + 41 dots on row 4).
  const goldX = 47 * 8 + 4;
  const goldY = 26 * 8 + 4;

  return (
    <figure className="data-figure" aria-labelledby="fig-sat-title">
      <div className="fig-head">
        <span className="eyebrow">Public Record Figure &nbsp; / &nbsp; Class of 2026</span>
        <h3 id="fig-sat-title">One in 2,829: finding a single 1600 in the field</h3>
        <p className="fig-lead">
          Each dot below represents one Class of 2026 SAT test taker out of a 2,829-student slice. Exactly one dot is a
          perfect 1600 (691 out of 1,954,833 test takers, or 0.04 percent).
        </p>
      </div>

      <div className="fig-controls" role="group" aria-label="SAT distribution view">
        <button
          type="button"
          className="fig-btn"
          aria-pressed={mode === "perfect" ? "true" : "false"}
          onClick={() => setMode("perfect")}
        >
          1 in 2,829 (1600)
        </button>
        <button
          type="button"
          className="fig-btn"
          aria-pressed={mode === "topband" ? "true" : "false"}
          onClick={() => setMode("topband")}
        >
          Top band (1400 to 1600: 9%)
        </button>
        <button
          type="button"
          className="fig-btn"
          aria-pressed={spotlight ? "true" : "false"}
          onClick={() => setSpotlight((s) => !s)}
        >
          {spotlight ? "Hide crosshair" : "Spotlight the 1600"}
        </button>
      </div>

      <div className="fig-canvas">
        <svg
          role="img"
          viewBox="0 0 536 344"
          className="sat-svg"
          aria-label="Dot matrix of 2,829 Class of 2026 SAT test takers showing 2,828 muted dots and exactly 1 gold dot representing a perfect 1600 score."
        >
          <title>2,829 SAT test takers with 1 gold dot for a perfect 1600 score</title>
          <defs>
            <pattern id={patternId} width="8" height="8" patternUnits="userSpaceOnUse">
              <circle cx="4" cy="4" r="1.75" className="sat-dot-base" />
            </pattern>
            <pattern id={topPatternId} width="8" height="8" patternUnits="userSpaceOnUse">
              <circle cx="4" cy="4" r="2.05" className="sat-dot-band" />
            </pattern>
          </defs>
          {/* 67 x 42 = 2,814 dots */}
          <rect x="0" y="0" width="536" height="336" fill={`url(#${patternId})`} />
          {/* Final partial row: 15 dots -> 2,814 + 15 = 2,829 exact dots */}
          <rect x="0" y="336" width="120" height="8" fill={`url(#${patternId})`} />

          {mode === "topband" && (
            <>
              {/* 242 dots = 3 full rows (201) + 41 dots on row 4 (167,152 / 691 = 241.9 -> 8.55%, rounded to 9%) */}
              <rect x="0" y="0" width="536" height="24" fill={`url(#${topPatternId})`} />
              <rect x="0" y="24" width="328" height="8" fill={`url(#${topPatternId})`} />
            </>
          )}

          {/* Mask the base dot under the single gold 1600 dot so total remains strictly 2,829 */}
          <circle cx={goldX} cy={goldY} r="3.4" className="sat-dot-mask" />
          {spotlight && (
            <g className="sat-crosshair" aria-hidden="true">
              <line x1={goldX} y1="0" x2={goldX} y2={goldY - 12} />
              <line x1={goldX} y1={goldY + 12} x2={goldX} y2="344" />
              <line x1="0" y1={goldY} x2={goldX - 12} y2={goldY} />
              <line x1={goldX + 12} y1={goldY} x2="536" y2={goldY} />
              <circle cx={goldX} cy={goldY} r="10.5" className="sat-ring" />
            </g>
          )}
          <circle cx={goldX} cy={goldY} r="3.1" className="sat-dot-gold" />
        </svg>
      </div>

      <dl className="fig-stats">
        <div>
          <dt>Class of 2026 test takers</dt>
          <dd>1,954,833</dd>
        </div>
        <div>
          <dt>Perfect 1600 scores</dt>
          <dd>691 (0.04%)</dd>
        </div>
        <div>
          <dt>Exact ratio</dt>
          <dd>1 in 2,829</dd>
        </div>
        <div>
          <dt>1400 to 1600 band</dt>
          <dd>167,152 (9%)</dd>
        </div>
      </dl>

      <figcaption className="fig-caption">
        Source: College Board, 2026 SAT Suite of Assessments Annual Report: Total Group.{" "}
        <a href="/correction/">Test your eye in Today’s Correction.</a>
      </figcaption>
    </figure>
  );
}

/* 2. How a War Gets Sold (755,190 four-minute talks = 5.7 years nonstop) */
function WarTalksFigure() {
  const [lens, setLens] = useState<"time" | "reach" | "output">("time");

  return (
    <figure className="data-figure" aria-labelledby="fig-war-title">
      <div className="fig-head">
        <span className="eyebrow">Public Record Figure &nbsp; / &nbsp; CPI 1917 to 1919</span>
        <h3 id="fig-war-title">755,190 four-minute speeches equals 5.7 years nonstop</h3>
        <p className="fig-lead">
          Inside an 18-month domestic campaign, 75,000 volunteer Four Minute Men delivered 3,020,760 minutes of
          documented war speeches (50,346 hours, or 5.7 years talking 24 hours a day without pause).
        </p>
      </div>

      <div className="fig-controls" role="group" aria-label="CPI scale view">
        <button
          type="button"
          className="fig-btn"
          aria-pressed={lens === "time" ? "true" : "false"}
          onClick={() => setLens("time")}
        >
          Nonstop speech time
        </button>
        <button
          type="button"
          className="fig-btn"
          aria-pressed={lens === "reach" ? "true" : "false"}
          onClick={() => setLens("reach")}
        >
          Reach vs federal cost
        </button>
        <button
          type="button"
          className="fig-btn"
          aria-pressed={lens === "output" ? "true" : "false"}
          onClick={() => setLens("output")}
        >
          Full CPI apparatus
        </button>
      </div>

      {lens === "time" && (
        <div className="fig-canvas">
          <svg
            role="img"
            viewBox="0 0 640 210"
            className="war-svg"
            aria-label="Bar comparison showing the 1.5-year domestic CPI campaign beside 5.7 years of nonstop Four Minute Men speeches, 3.8 times continuous real time."
          >
            <title>1.5-year domestic campaign compared to 5.7 years of nonstop speeches</title>
            <text x="0" y="22" className="svg-label">
              Domestic CPI campaign window (Apr 1917 to Nov 1918)
            </text>
            <rect x="0" y="34" width="600" height="30" className="bar-track" rx="2" />
            <rect x="0" y="34" width="157" height="30" className="bar-muted" rx="2" />
            <text x="169" y="54" className="svg-value">
              1.5 years (18 months)
            </text>

            <text x="0" y="106" className="svg-label">
              Four Minute Men runtime (755,190 talks x 4 min = 3,020,760 min)
            </text>
            <rect x="0" y="118" width="600" height="34" className="bar-track" rx="2" />
            <rect x="0" y="118" width="600" height="34" className="bar-accent" rx="2" />
            {/* Year dividers across the 5.74-year bar (104.5 px per year) */}
            {[1, 2, 3, 4, 5].map((yr) => (
              <g key={yr} aria-hidden="true">
                <line x1={yr * 104.5} y1="118" x2={yr * 104.5} y2="152" className="bar-tick" />
                <text x={yr * 104.5 - 52} y="140" textAnchor="middle" className="svg-bar-inner">
                  Yr {yr}
                </text>
              </g>
            ))}
            <text x="560" y="140" textAnchor="middle" className="svg-bar-inner">
              +0.7
            </text>

            <text x="0" y="182" className="svg-note">
              50,346 hours (2,097.75 days) of nonstop speeches delivered across 5,200 communities (3.8x real time).
            </text>
          </svg>
        </div>
      )}

      {lens === "reach" && (
        <dl className="fig-cards">
          <div>
            <dt>Volunteer speakers</dt>
            <dd>75,000</dd>
            <p>Local civic and theater speakers organized across 5,200 U.S. communities.</p>
          </div>
          <div>
            <dt>Estimated listeners</dt>
            <dd>314,454,514</dd>
            <p>Cumulative audience reached during movie reel changes and town meetings.</p>
          </div>
          <div>
            <dt>Federal cost</dt>
            <dd>~$100,000</dd>
            <p>Little more than $100,000 over eighteen months for the entire speaking division.</p>
          </div>
        </dl>
      )}

      {lens === "output" && (
        <dl className="fig-cards">
          <div>
            <dt>Pamphlets printed</dt>
            <dd>75,000,000</dd>
            <p>Distributed in multiple languages with help from over 3,000 writers and historians.</p>
          </div>
          <div>
            <dt>Visual designs</dt>
            <dd>1,438</dd>
            <p>Posters and drawings created by the Division of Pictorial Publicity.</p>
          </div>
          <div>
            <dt>Official daily paper</dt>
            <dd>100,000 / day</dd>
            <p>Daily circulation reached by the committee’s own Official Bulletin.</p>
          </div>
        </dl>
      )}

      <figcaption className="fig-caption">
        Source: George Creel, Complete Report of the Chairman of the Committee on Public Information (U.S. Government
        Printing Office, 1920). <a href="/correction/">Test your eye in Today’s Correction.</a>
      </figcaption>
    </figure>
  );
}

/* 3. Mississippi Senate Gap (1870 to 2027 timeline ruler) */
const MS_MILESTONES = [
  {
    id: "1870",
    year: 1870,
    label: "1870",
    title: "Hiram Revels seated (48 to 8)",
    detail:
      "Fifteenth Amendment ratified. Mississippi's legislature elects Hiram Revels to an unexpired term; sworn in February 25, 1870 as the first African American in Congress.",
    phase: "served",
  },
  {
    id: "1875",
    year: 1875,
    label: "1875 to 1881",
    title: "Blanche K. Bruce serves full six-year term",
    detail:
      "Elected by the Mississippi legislature for 1875 to 1881. On February 14, 1879, Bruce becomes the first African American to preside over the Senate. His departure in March 1881 starts the gap.",
    phase: "served",
  },
  {
    id: "1890",
    year: 1894,
    label: "1890 / 1898",
    title: "1890 Constitution & Williams v. Mississippi",
    detail:
      "Article 12 imposes a poll tax (Sec. 241) and constitutional understanding clause (Sec. 244). On April 25, 1898, a unanimous Supreme Court upholds them as facially neutral on race.",
    phase: "barrier",
  },
  {
    id: "1913",
    year: 1913,
    label: "1913",
    title: "Seventeenth Amendment ratified",
    detail:
      "Direct popular election of U.S. senators begins on April 8, 1913, more than twenty years after Mississippi's 1890 rules had already locked most Black citizens off the voter rolls.",
    phase: "barrier",
  },
  {
    id: "1965",
    year: 1965,
    label: "1965",
    title: "Voting Rights Act signed",
    detail:
      "Signed August 6, 1965, ninety-five years after the Fifteenth Amendment. Outlaws literacy tests, authorizes federal examiners, and creates Section 5 preclearance.",
    phase: "reform",
  },
  {
    id: "1967",
    year: 1967,
    label: "1967",
    title: "Edward Brooke seated for Massachusetts",
    detail:
      "Ends an 86-year national gap in the U.S. Senate. Mississippi's own Senate gap continues for another sixty years through the 119th Congress.",
    phase: "reform",
  },
  {
    id: "2027",
    year: 2027,
    label: "Nov 2026 / Jan 2027",
    title: "145-year gap ends",
    detail:
      "In November 2026, Mississippi voters elect the state's first Black U.S. senator since Blanche K. Bruce. The new term starts January 3, 2027, about 145 years and ten months after Bruce left office.",
    phase: "end",
  },
] as const;

function MississippiTimelineFigure() {
  const [selectedId, setSelectedId] = useState<string>("2027");
  const active = MS_MILESTONES.find((m) => m.id === selectedId) ?? MS_MILESTONES[MS_MILESTONES.length - 1];

  const minYear = 1870;
  const maxYear = 2027;
  const xFor = (year: number) => 28 + ((year - minYear) / (maxYear - minYear)) * 584;

  return (
    <figure className="data-figure" aria-labelledby="fig-ms-title">
      <div className="fig-head">
        <span className="eyebrow">Public Record Figure &nbsp; / &nbsp; 1870 to 2027</span>
        <h3 id="fig-ms-title">157 years on one true-scale ruler</h3>
        <p className="fig-lead">
          Select any milestone along the ruler. Eleven years of Reconstruction representation (1870 to 1881) sit beside
          a 145-year gap that ended with Mississippi’s November 2026 election (term beginning January 3, 2027).
        </p>
      </div>

      <div className="fig-canvas">
        <svg
          role="img"
          viewBox="0 0 640 156"
          className="timeline-svg"
          aria-label="True-scale timeline from 1870 to 2027 showing Hiram Revels (1870 to 1871) and Blanche K. Bruce (1875 to 1881), a 145-year gap spanning the 1890 Constitution, 1913 direct elections, and 1965 Voting Rights Act, ending with the term starting January 3, 2027."
        >
          <title>Mississippi Black U.S. Senate representation timeline, 1870 to 2027</title>

          {/* Base ruler rail */}
          <line x1={xFor(1870)} y1="74" x2={xFor(2027)} y2="74" className="tl-rail" />

          {/* Reconstruction terms */}
          <rect x={xFor(1870)} y="58" width={Math.max(4, xFor(1871) - xFor(1870))} height="32" className="tl-served" />
          <rect x={xFor(1875)} y="58" width={Math.max(12, xFor(1881) - xFor(1875))} height="32" className="tl-served" />

          {/* 145-year gap bar */}
          <rect x={xFor(1881)} y="66" width={xFor(2027) - xFor(1881)} height="16" className="tl-gap" />
          <text x={(xFor(1881) + xFor(2027)) / 2} y="46" textAnchor="middle" className="svg-accent-label">
            145-year gap (March 1881 to January 3, 2027)
          </text>

          {/* End marker */}
          <rect x={xFor(2026.8)} y="54" width="6" height="40" className="tl-served" />

          {/* Decade ticks */}
          {[1870, 1890, 1910, 1930, 1950, 1970, 1990, 2010, 2027].map((yr) => (
            <g key={yr} aria-hidden="true">
              <line x1={xFor(yr)} y1="90" x2={xFor(yr)} y2="99" className="tl-tick" />
              <text x={xFor(yr)} y="116" textAnchor="middle" className="svg-tick-label">
                {yr}
              </text>
            </g>
          ))}

          {/* Active milestone indicator */}
          <g aria-hidden="true">
            <line x1={xFor(active.year)} y1="52" x2={xFor(active.year)} y2="96" className="tl-active-line" />
            <circle cx={xFor(active.year)} cy="74" r="7" className="tl-active-dot" />
          </g>

          <text x={xFor(1870)} y="144" className="svg-note">
            Black population share in Mississippi: over 37.8% (highest in U.S., HRSA).
          </text>
        </svg>
      </div>

      <div className="fig-controls" role="group" aria-label="Select timeline milestone">
        {MS_MILESTONES.map((m) => (
          <button
            key={m.id}
            type="button"
            className="fig-btn"
            aria-pressed={m.id === active.id ? "true" : "false"}
            onClick={() => setSelectedId(m.id)}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="fig-detail" role="region" aria-live="polite" aria-label="Selected milestone details">
        <span className="meta">{active.label}</span>
        <h4>{active.title}</h4>
        <p>{active.detail}</p>
      </div>

      <figcaption className="fig-caption">
        Sources: U.S. Senate Historical Office, Cornell LII (Williams v. Mississippi, 170 U.S. 213), National Archives
        (17th Amendment, Voting Rights Act of 1965), HRSA, Associated Press via WLOX (Nov 2026).{" "}
        <a href="/correction/">Test your eye in Today’s Correction.</a>
      </figcaption>
    </figure>
  );
}

/* 4. Medicaid Prior Authorization (14 of 100 denied vs 89 of 100 never appeal, STRICTLY SEPARATE) */
const PA_PROGRAMS = {
  medicaid: {
    label: "Medicaid Managed Care",
    denied: 14,
    overturned: 47,
    clock: "72h urgent / 7 days standard",
    external: "Not required federally (15 of 39 states in 2024)",
  },
  medicare: {
    label: "Medicare Advantage",
    denied: 12,
    overturned: 67,
    clock: "72h urgent / 7 days standard",
    external: "Automatic independent external review",
  },
  aca: {
    label: "ACA Marketplace",
    denied: 18,
    overturned: 43,
    clock: "Excluded from CMS-0057-F cap",
    external: "Varies by state and federal review",
  },
} as const;

type ProgramKey = keyof typeof PA_PROGRAMS;

function WaffleGrid({ filled, label, accentKind }: { filled: number; label: string; accentKind: "denial" | "noappeal" }) {
  const cells = [];
  for (let i = 0; i < 100; i++) {
    const col = i % 10;
    const row = Math.floor(i / 10);
    cells.push(
      <rect
        key={i}
        x={col * 16 + 1}
        y={row * 16 + 1}
        width="13"
        height="13"
        rx="1.5"
        className={i < filled ? `waffle-fill-${accentKind}` : "waffle-empty"}
      />,
    );
  }
  return (
    <svg role="img" viewBox="0 0 160 160" className="waffle-svg" aria-label={label}>
      <title>{label}</title>
      {cells}
    </svg>
  );
}

function MedicaidSeparateFigure() {
  const [program, setProgram] = useState<ProgramKey>("medicaid");
  const current = PA_PROGRAMS[program];

  return (
    <figure className="data-figure" aria-labelledby="fig-medicaid-title">
      <div className="fig-head">
        <span className="eyebrow">Public Record Figure &nbsp; / &nbsp; Two Distinct Studies</span>
        <h3 id="fig-medicaid-title">14 of 100 standard requests denied; 89 of 100 denied enrollees never appeal</h3>
        <p className="fig-lead">
          These two grids come from separate federal datasets and reporting periods. They are displayed side by side and
          are never multiplied or chained together.
        </p>
      </div>

      <div className="medicaid-split">
        <section className="study-panel" aria-labelledby="study-kff-heading">
          <span className="meta">Study A &nbsp; / &nbsp; KFF analysis of 2025 filings (Aug 2026)</span>
          <h4 id="study-kff-heading">
            {current.denied} of 100 standard requests denied ({current.label})
          </h4>
          <div className="fig-controls compact" role="group" aria-label="Compare program denial rates in Study A">
            {(Object.keys(PA_PROGRAMS) as ProgramKey[]).map((key) => (
              <button
                key={key}
                type="button"
                className="fig-btn"
                aria-pressed={program === key ? "true" : "false"}
                onClick={() => setProgram(key)}
              >
                {PA_PROGRAMS[key].label}
              </button>
            ))}
          </div>
          <div className="waffle-row">
            <WaffleGrid
              filled={current.denied}
              accentKind="denial"
              label={`100-square grid showing ${current.denied} of 100 standard prior authorization requests denied in ${current.label} in 2025 insurer filings analyzed by KFF in August 2026.`}
            />
            <dl className="study-facts">
              <div>
                <dt>Standard denial rate</dt>
                <dd>{current.denied}%</dd>
              </div>
              <div>
                <dt>Appealed denials overturned</dt>
                <dd>{current.overturned}%</dd>
              </div>
              <div>
                <dt>External review</dt>
                <dd>{current.external}</dd>
              </div>
            </dl>
          </div>
        </section>

        <div className="study-divider" role="note">
          <span>Separate study &nbsp; / &nbsp; Do not chain</span>
        </div>

        <section className="study-panel" aria-labelledby="study-oig-heading">
          <span className="meta">Study B &nbsp; / &nbsp; HHS OIG multi-state audit (Jul 2023)</span>
          <h4 id="study-oig-heading">89 of 100 denied Medicaid enrollees did not appeal</h4>
          <p className="study-sub">
            Audited 115 Medicaid managed care plans across 37 states covering 29.8 million enrollees (12.5% denied
            overall in that audit).
          </p>
          <div className="waffle-row">
            <WaffleGrid
              filled={89}
              accentKind="noappeal"
              label="100-square grid showing 89 of 100 denied Medicaid managed care enrollees did not appeal for reconsideration in the July 2023 HHS OIG audit, while 11 of 100 appealed."
            />
            <dl className="study-facts">
              <div>
                <dt>Did not appeal to plan</dt>
                <dd>89%</dd>
              </div>
              <div>
                <dt>Appealed to plan</dt>
                <dd>11%</dd>
              </div>
              <div>
                <dt>Overturned when appealed (OIG)</dt>
                <dd>36%</dd>
              </div>
            </dl>
          </div>
        </section>
      </div>

      <figcaption className="fig-caption">
        Sources: Study A from KFF (August 13, 2026) analyzing 2025 CMS-0057-F public filings. Study B from HHS OIG
        (OEI-09-19-00350, July 2023) as summarized in KFF (August 2025). Distinct populations and years; kept strictly
        separate. <a href="/correction/">Test your eye in Today’s Correction.</a>
      </figcaption>
    </figure>
  );
}

/* 5. Campaign Money ($3,500 vs $4.4 billion proportional scale) */
function CampaignMoneyFigure() {
  const [view, setView] = useState<"scale" | "ie3" | "cycle26">("scale");

  return (
    <figure className="data-figure" aria-labelledby="fig-money-title">
      <div className="fig-head">
        <span className="eyebrow">Public Record Figure &nbsp; / &nbsp; Buckley to 2026</span>
        <h3 id="fig-money-title">$3,500 direct cap vs $4.4 billion in independent spending</h3>
        <p className="fig-lead">
          Fifty years after Buckley v. Valeo, federal law caps what one person can give a candidate at $3,500 per
          election (2025 to 2026) while independent expenditures reached $4.4 billion in 2023 to 2024: a ratio of
          1,257,143 to 1.
        </p>
      </div>

      <div className="fig-controls" role="group" aria-label="Campaign finance comparison view">
        <button
          type="button"
          className="fig-btn"
          aria-pressed={view === "scale" ? "true" : "false"}
          onClick={() => setView("scale")}
        >
          $3,500 vs $4.4B scale
        </button>
        <button
          type="button"
          className="fig-btn"
          aria-pressed={view === "ie3" ? "true" : "false"}
          onClick={() => setView("ie3")}
        >
          2023 to 2024 Congressional IE
        </button>
        <button
          type="button"
          className="fig-btn"
          aria-pressed={view === "cycle26" ? "true" : "false"}
          onClick={() => setView("cycle26")}
        >
          2025 to 2026 18-month ledger
        </button>
      </div>

      {view === "scale" && (
        <div className="fig-canvas">
          <svg
            role="img"
            viewBox="0 0 640 215"
            className="money-svg"
            aria-label="Linear scale comparison showing $4.4 billion in 2023 to 2024 reported independent expenditures filling a 600-pixel bar while the $3,500 individual per-election candidate cap equals 0.00048 pixels, less than one thousandth of a pixel."
          >
            <title>Proportional linear scale of $3,500 individual cap versus $4.4 billion independent expenditures</title>
            <text x="0" y="22" className="svg-label">
              Reported independent expenditures, 2023 to 2024 (FEC 24-month summary)
            </text>
            <rect x="0" y="34" width="600" height="36" className="bar-accent" rx="2" />
            <text x="14" y="57" className="svg-bar-inner">
              $4,400,000,000 ($4.4 billion)
            </text>

            <text x="0" y="108" className="svg-label">
              Individual per-election direct cap to a federal candidate, 2025 to 2026 (FEC limit)
            </text>
            <rect x="0" y="120" width="600" height="36" className="bar-track" rx="2" />
            {/* True linear width on a 600px track is 0.000477px; draw a 1px hairline indicator + exact math callout */}
            <rect x="0" y="120" width="1.5" height="36" className="bar-gold" />
            <text x="16" y="143" className="svg-value">
              $3,500 (true linear width: 0.00048 px on a 600 px bar)
            </text>

            <text x="0" y="186" className="svg-note">
              It takes 1,257,143 maximum $3,500 candidate gifts to equal $4.4 billion in independent spending.
            </text>
          </svg>
        </div>
      )}

      {view === "ie3" && (
        <div className="fig-canvas">
          <svg
            role="img"
            viewBox="0 0 640 215"
            className="money-svg"
            aria-label="Proportional bars for 2023 to 2024 congressional independent expenditures: Super PACs spent $1.49 billion, Hybrid PACs spent $578.3 million, and traditional registered PACs spent $50.4 million."
          >
            <title>2023 to 2024 Congressional Independent Expenditures by committee type</title>

            <text x="0" y="20" className="svg-label">
              Super PACs (independent expenditure-only committees)
            </text>
            <rect x="0" y="30" width="580" height="28" className="bar-accent" rx="2" />
            <text x="12" y="49" className="svg-bar-inner">
              $1,490,142,156
            </text>

            <text x="0" y="88" className="svg-label">
              Hybrid PACs (with non-contribution accounts)
            </text>
            <rect x="0" y="98" width="580" height="28" className="bar-track" rx="2" />
            <rect x="0" y="98" width="225" height="28" className="bar-muted" rx="2" />
            <text x="237" y="117" className="svg-value">
              $578,345,236 (38.8% of Super PAC total)
            </text>

            <text x="0" y="156" className="svg-label">
              Traditional registered PACs
            </text>
            <rect x="0" y="166" width="580" height="28" className="bar-track" rx="2" />
            <rect x="0" y="166" width="20" height="28" className="bar-gold" rx="2" />
            <text x="32" y="185" className="svg-value">
              $50,408,494 (3.4% of Super PAC total)
            </text>
          </svg>
        </div>
      )}

      {view === "cycle26" && (
        <dl className="fig-cards">
          <div>
            <dt>PAC receipts (18 months)</dt>
            <dd>$8.3 billion</dd>
            <p>Raised by PACs through June 30, 2026 ($6.5B spent; $643.4M in independent expenditures).</p>
          </div>
          <div>
            <dt>Congressional candidates</dt>
            <dd>$2.8 billion</dd>
            <p>Collected by 315 Senate candidates ($864.3M) and 2,427 House candidates through June 30, 2026.</p>
          </div>
          <div>
            <dt>Direct individual caps</dt>
            <dd>$3,500 / election</dd>
            <p>$7,000 primary + general to a federal candidate; $44,300/year to a national committee.</p>
          </div>
        </dl>
      )}

      <figcaption className="fig-caption">
        Sources: Federal Election Commission 2025 to 2026 Contribution Limits, 2023 to 2024 24-Month Summary, Table IE3
        (Congressional Independent Expenditures), and 2025 to 2026 18-Month Summary.{" "}
        <a href="/correction/">Test your eye in Today’s Correction.</a>
      </figcaption>
    </figure>
  );
}

/* 6. Neural Data Privacy Laws (4-state coverage comparison matrix, responsive container-queried table) */
type NeuralStateRow = {
  state: string;
  statute: string;
  effective: string;
  home: string;
  cns: string;
  peripheral: "Covered" | "Excluded";
  inferences: "ID-use tied" | "Excluded" | "Not specified";
  limit: string;
};

const NEURAL_STATES: readonly NeuralStateRow[] = [
  {
    state: "Colorado",
    statute: "HB 24-1058",
    effective: "August 7, 2024",
    home: "Colorado Privacy Act",
    cns: "Covered",
    peripheral: "Covered",
    inferences: "ID-use tied",
    limit: "Biological data protection tied to use or intent for identification",
  },
  {
    state: "California",
    statute: "SB 1223",
    effective: "January 1, 2025",
    home: "California Consumer Privacy Act (CCPA)",
    cns: "Covered",
    peripheral: "Covered",
    inferences: "Excluded",
    limit: "Excludes mental-state inferences drawn from nonneural data",
  },
  {
    state: "Montana",
    statute: "SB 163",
    effective: "October 1, 2025",
    home: "Genetic Information Privacy Act",
    cns: "Covered",
    peripheral: "Covered",
    inferences: "Excluded",
    limit: "Excludes pupil dilation, motor activity, and breathing rate",
  },
  {
    state: "Connecticut",
    statute: "PA 25-113 (SB 1295)",
    effective: "July 1, 2026",
    home: "Connecticut Data Privacy Act",
    cns: "Covered",
    peripheral: "Excluded",
    inferences: "Not specified",
    limit: "Central nervous system only; omits peripheral nerves altogether",
  },
];

function NeuralMatrixFigure() {
  const [filter, setFilter] = useState<"all" | "peripheral" | "excluded-inf">("all");
  const captionId = useId();

  const matches = (row: NeuralStateRow) => {
    if (filter === "peripheral") return row.peripheral === "Covered";
    if (filter === "excluded-inf") return row.inferences === "Excluded";
    return true;
  };

  return (
    <figure className="data-figure" aria-labelledby="fig-neural-title">
      <div className="fig-head">
        <span className="eyebrow">Public Record Figure &nbsp; / &nbsp; U.S. Coverage as of July 2026</span>
        <h3 id="fig-neural-title">4 states with active neural data laws; 46 without</h3>
        <p className="fig-lead">
          No federal statute governs consumer brain wearables outside HIPAA’s clinical perimeter. Four states enacted
          distinct statutory boundaries between August 2024 and July 2026.
        </p>
      </div>

      <div className="fig-canvas">
        <svg
          role="img"
          viewBox="0 0 600 54"
          className="neural-bar-svg"
          aria-label="50-state statutory coverage bar showing 4 states with active neural data privacy statutes (Colorado, California, Montana, Connecticut) and 46 states without a state neural data statute as of July 2026."
        >
          <title>4 of 50 U.S. states have active neural data privacy laws as of July 2026</title>
          <rect x="0" y="8" width="600" height="22" className="bar-track" rx="2" />
          <rect x="0" y="8" width="48" height="22" className="bar-accent" rx="2" />
          <text x="0" y="48" className="svg-label">
            4 states enacted (8%): CO, CA, MT, CT
          </text>
          <text x="600" y="48" textAnchor="end" className="svg-note">
            46 states without state neural statute (92%) | 0 federal consumer statutes
          </text>
        </svg>
      </div>

      <div className="fig-controls" role="group" aria-label="Filter neural data matrix">
        <button
          type="button"
          className="fig-btn"
          aria-pressed={filter === "all" ? "true" : "false"}
          onClick={() => setFilter("all")}
        >
          All 4 states
        </button>
        <button
          type="button"
          className="fig-btn"
          aria-pressed={filter === "peripheral" ? "true" : "false"}
          onClick={() => setFilter("peripheral")}
        >
          Covers peripheral nerves (3)
        </button>
        <button
          type="button"
          className="fig-btn"
          aria-pressed={filter === "excluded-inf" ? "true" : "false"}
          onClick={() => setFilter("excluded-inf")}
        >
          Excludes nonneural inferences (2)
        </button>
      </div>

      {/* Modern Web Guidance responsive-table: keyboard-scrollable region + container query stacking */}
      <div className="matrix-wrapper" tabIndex={0} role="region" aria-labelledby={captionId}>
        <table className="neural-matrix">
          <caption id={captionId}>Four-state neural data privacy coverage matrix (enacted through July 2026)</caption>
          <thead>
            <tr>
              <th scope="col">State</th>
              <th scope="col">Statute &amp; Home</th>
              <th scope="col">Central Nervous System</th>
              <th scope="col">Peripheral Nerves</th>
              <th scope="col">Nonneural Inferences</th>
              <th scope="col">Key Statutory Limit</th>
            </tr>
          </thead>
          <tbody>
            {NEURAL_STATES.map((row) => {
              const hit = matches(row);
              return (
                <tr key={row.state} className={hit ? "matrix-match" : "matrix-dim"}>
                  <th scope="row">{row.state}</th>
                  <td>
                    <strong>{row.statute}</strong>
                    <span className="matrix-sub">{row.home}</span>
                    <span className="matrix-sub">Eff. {row.effective}</span>
                  </td>
                  <td>
                    <span className="badge-yes">{row.cns}</span>
                  </td>
                  <td>
                    <span className={row.peripheral === "Covered" ? "badge-yes" : "badge-no"}>{row.peripheral}</span>
                  </td>
                  <td>
                    <span className="badge-warn">{row.inferences}</span>
                  </td>
                  <td>{row.limit}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <figcaption className="fig-caption">
        Sources: Colorado HB 24-1058, California CPPA analysis of SB 1223, Montana SB 163 (Morrison Foerster),
        Connecticut Public Act 25-113, Future of Privacy Forum (June 2026), UNESCO (Nov 2025).{" "}
        <a href="/correction/">Test your eye in Today’s Correction.</a>
      </figcaption>
    </figure>
  );
}

const FIGURES: Record<string, () => React.ReactNode> = {
  "the-perfect-score-sat-1600-admissions-2026": () => <SatDotFigure />,
  "how-a-war-gets-sold-committee-on-public-information": () => <WarTalksFigure />,
  "mississippi-senate-gap-since-1881": () => <MississippiTimelineFigure />,
  "when-medicaid-says-no-prior-authorization": () => <MedicaidSeparateFigure />,
  "what-money-may-buy-buckley-to-2026": () => <CampaignMoneyFigure />,
  "who-owns-a-thought-neural-data-privacy-laws": () => <NeuralMatrixFigure />,
};

export function EssayFigure({ slug }: { slug: string }) {
  const render = FIGURES[slug];
  if (!render) return null;
  return <>{render()}</>;
}
