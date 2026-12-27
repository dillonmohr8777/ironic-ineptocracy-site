"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  CORRECTION_TOPICS,
  EMPTY_PROGRESS,
  MAX_TRIES,
  PUZZLES,
  applyCompletion,
  buildShareCard,
  dailyPuzzleIndex,
  dailyRecordForDate,
  effectiveStreak,
  utcDayKey,
  type CorrectionPuzzle,
  type DailyRecord,
  type PuzzleRecord,
  type SavedProgress,
} from "@/lib/corrections";

const STORAGE_KEY = "ironic_correction_v1";

function readProgress(): SavedProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    if (!parsed || typeof parsed !== "object") return EMPTY_PROGRESS;
    const solved: Record<number, PuzzleRecord> = {};
    if (parsed.solved && typeof parsed.solved === "object") {
      for (const [k, v] of Object.entries(parsed.solved)) {
        const id = Number(k);
        if (
          Number.isInteger(id) &&
          id >= 1 &&
          id <= PUZZLES.length &&
          v &&
          typeof v === "object" &&
          typeof (v as PuzzleRecord).tries === "number" &&
          typeof (v as PuzzleRecord).won === "boolean" &&
          typeof (v as PuzzleRecord).date === "string"
        ) {
          solved[id] = v as PuzzleRecord;
        }
      }
    }
    const dailyCompleted: Record<string, DailyRecord> = {};
    if (parsed.dailyCompleted && typeof parsed.dailyCompleted === "object") {
      for (const [dateKey, v] of Object.entries(parsed.dailyCompleted)) {
        if (
          /^\d{4}-\d{2}-\d{2}$/.test(dateKey) &&
          v &&
          typeof v === "object" &&
          typeof (v as DailyRecord).puzzleId === "number" &&
          typeof (v as DailyRecord).tries === "number" &&
          typeof (v as DailyRecord).won === "boolean"
        ) {
          dailyCompleted[dateKey] = v as DailyRecord;
        }
      }
    }
    return {
      solved,
      dailyCompleted,
      streak: typeof parsed.streak === "number" && parsed.streak >= 0 ? parsed.streak : 0,
      bestStreak: typeof parsed.bestStreak === "number" && parsed.bestStreak >= 0 ? parsed.bestStreak : 0,
      lastDailyDate: typeof parsed.lastDailyDate === "string" ? parsed.lastDailyDate : "",
    };
  } catch {
    return EMPTY_PROGRESS;
  }
}

function writeProgress(next: SavedProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Browser storage can be disabled in private mode; continue gracefully in memory.
  }
}

function legacyCopy(text: string): boolean {
  const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const field = Object.assign(document.createElement("textarea"), { value: text });
  field.setAttribute("readonly", "");
  field.style.cssText = "position:fixed;inset-block-start:0;opacity:0";
  document.body.append(field);
  field.select();
  try {
    return document.execCommand("copy");
  } finally {
    field.remove();
    previousFocus?.focus({ preventScroll: true });
  }
}

export function CorrectionDesk() {
  const sharePreId = useId();
  const [todayIndex, setTodayIndex] = useState(0);
  const [todayKey, setTodayKey] = useState("2026-12-26");
  const [activeIndex, setActiveIndex] = useState(0);
  const [progress, setProgress] = useState<SavedProgress>(EMPTY_PROGRESS);
  const [checked, setChecked] = useState<number[]>([]);
  const [finished, setFinished] = useState<{ won: boolean; tries: number } | null>(null);
  const [statusMessage, setStatusMessage] = useState("");
  const [topicFilter, setTopicFilter] = useState<string>("all");

  const startedSet = useRef<Set<number>>(new Set());
  const copyButtonRef = useRef<HTMLButtonElement>(null);
  const copyTipRef = useRef<HTMLSpanElement>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastCopyMsgRef = useRef("");

  useEffect(() => {
    const now = new Date();
    const idx = dailyPuzzleIndex(now);
    const key = utcDayKey(now);
    const loaded = readProgress();
    setTodayIndex(idx);
    setTodayKey(key);
    setActiveIndex(idx);
    setProgress(loaded);
    const todayRecord = dailyRecordForDate(loaded, key, PUZZLES[idx].id);
    if (todayRecord) {
      setFinished({ won: todayRecord.won, tries: todayRecord.tries });
      setChecked([]);
    } else {
      setFinished(null);
      setChecked([]);
    }
  }, []);

  const puzzle: CorrectionPuzzle = PUZZLES[activeIndex] ?? PUZZLES[0];
  const isToday = activeIndex === todayIndex;
  const solvedCount = Object.keys(progress.solved).length;
  const displayedStreak = effectiveStreak(progress, todayKey);
  const triesRemaining = Math.max(0, MAX_TRIES - checked.length);

  const shareText = useMemo(() => {
    if (!finished) return "";
    return buildShareCard(puzzle, finished.tries, finished.won, displayedStreak, solvedCount);
  }, [finished, puzzle, displayedStreak, solvedCount]);

  // Modern Web Guidance copy-button: Invoker Commands (`command="--copy"`) with click fallback.
  useEffect(() => {
    function reportCopy(button: HTMLButtonElement, ok: boolean) {
      const tip = copyTipRef.current;
      if (!tip) return;
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      button.removeAttribute("data-copied");
      button.removeAttribute("data-failed");
      let message = ok ? "Copied" : "Copy failed";
      if (message === lastCopyMsgRef.current) message += "\u00A0";
      lastCopyMsgRef.current = message;
      tip.textContent = "";
      void button.offsetWidth;
      button.setAttribute(ok ? "data-copied" : "data-failed", "");
      requestAnimationFrame(() => {
        if (copyTipRef.current) copyTipRef.current.textContent = message;
      });
      copyTimerRef.current = setTimeout(() => {
        button.removeAttribute("data-copied");
        button.removeAttribute("data-failed");
        if (copyTipRef.current) copyTipRef.current.textContent = "";
      }, 2200);
    }

    async function runCopy(button: HTMLButtonElement, target: HTMLElement) {
      const text = target.innerText.trim();
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
        reportCopy(button, true);
      } catch {
        if (legacyCopy(text)) reportCopy(button, true);
        else reportCopy(button, false);
      }
    }

    const onCommand = (event: Event) => {
      const cmdEvent = event as Event & { command?: string; source?: EventTarget | null };
      if (cmdEvent.command !== "--copy") return;
      const button = cmdEvent.source;
      const target = cmdEvent.target;
      if (button instanceof HTMLButtonElement && button === copyButtonRef.current && target instanceof HTMLElement && target.id === sharePreId) {
        void runCopy(button, target);
      }
    };

    const onFallbackClick = (event: MouseEvent) => {
      if (event.defaultPrevented) return;
      const btn = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('button[command="--copy"]') : null;
      if (!btn || btn !== copyButtonRef.current) return;
      const targetId = btn.getAttribute("commandfor");
      const target = targetId ? document.getElementById(targetId) : null;
      if (target) void runCopy(btn, target);
    };

    const supportsCommand = "CommandEvent" in window;
    if (supportsCommand) {
      document.addEventListener("command", onCommand, true);
    } else {
      document.addEventListener("click", onFallbackClick);
    }
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      if (supportsCommand) {
        document.removeEventListener("command", onCommand, true);
      } else {
        document.removeEventListener("click", onFallbackClick);
      }
    };
  }, [sharePreId]);

  function openPuzzle(index: number) {
    const target = PUZZLES[index];
    if (!target) return;
    setActiveIndex(index);
    setChecked([]);
    if (index === todayIndex) {
      const todayRec = dailyRecordForDate(progress, todayKey, target.id);
      setFinished(todayRec ? { won: todayRec.won, tries: todayRec.tries } : null);
    } else {
      const saved = progress.solved[target.id];
      setFinished(saved ? { won: saved.won, tries: saved.tries } : null);
    }
    setStatusMessage(`Loaded file ${target.folio}: ${target.topic}.`);
  }

  function recordCompletion(won: boolean, tries: number) {
    const nextProgress = applyCompletion(progress, {
      puzzleId: puzzle.id,
      isToday,
      todayKey,
      won,
      tries,
    });

    setProgress(nextProgress);
    writeProgress(nextProgress);
    setFinished({ won, tries });

    const nextStreak = effectiveStreak(nextProgress, todayKey);
    window.gtag?.("event", "correction_solved", {
      puzzle_id: String(puzzle.id),
      essay: puzzle.essaySlug,
      solved: won ? "true" : "false",
      tries: String(tries),
      streak: String(nextStreak),
    });
  }

  function selectSegment(segIndex: number) {
    if (finished || checked.includes(segIndex)) return;

    if (!startedSet.current.has(puzzle.id)) {
      startedSet.current.add(puzzle.id);
      window.gtag?.("event", "correction_start", {
        puzzle_id: String(puzzle.id),
        essay: puzzle.essaySlug,
        mode: isToday ? "daily" : "archive",
      });
    }

    const nextTries = checked.length + 1;

    if (segIndex === puzzle.alteredIndex) {
      setStatusMessage(
        `Caught the altered phrase on try ${nextTries} of ${MAX_TRIES}. The verified record and primary source are now shown below.`,
      );
      recordCompletion(true, nextTries);
      return;
    }

    const nextChecked = [...checked, segIndex];
    setChecked(nextChecked);
    const left = MAX_TRIES - nextChecked.length;

    if (left <= 0) {
      setStatusMessage(
        `Phrase ${segIndex + 1} matches the source. All ${MAX_TRIES} tries used; the verified record is now shown below.`,
      );
      recordCompletion(false, MAX_TRIES);
    } else {
      const triesWord = left === 1 ? "1 try" : `${left} tries`;
      setStatusMessage(`Phrase ${segIndex + 1} matches the public record. ${triesWord} remaining.`);
    }
  }

  function revealRecord() {
    if (finished) return;
    if (!startedSet.current.has(puzzle.id)) {
      startedSet.current.add(puzzle.id);
      window.gtag?.("event", "correction_start", {
        puzzle_id: String(puzzle.id),
        essay: puzzle.essaySlug,
        mode: isToday ? "daily" : "archive",
      });
    }
    setStatusMessage("Showing the verified public record and primary source below.");
    recordCompletion(false, checked.length);
  }

  function openNextUnsolved() {
    for (let offset = 1; offset <= PUZZLES.length; offset++) {
      const idx = (activeIndex + offset) % PUZZLES.length;
      if (!progress.solved[PUZZLES[idx].id]) {
        openPuzzle(idx);
        return;
      }
    }
    openPuzzle((activeIndex + 1) % PUZZLES.length);
  }

  const filteredPuzzles = useMemo(() => {
    return PUZZLES.map((item, idx) => ({ item, idx })).filter(
      ({ item }) => topicFilter === "all" || item.essaySlug === topicFilter,
    );
  }, [topicFilter]);

  return (
    <div className="correction-desk">
      <div className="desk-bar" role="region" aria-label="Correction desk status">
        <div className="desk-metrics">
          <div>
            <span className="meta">Active file</span>
            <strong>
              {puzzle.folio} of 30 {isToday ? "(Today)" : "(Archive)"}
            </strong>
          </div>
          <div>
            <span className="meta">Topic</span>
            <strong>{puzzle.topic}</strong>
          </div>
          <div>
            <span className="meta">Daily streak</span>
            <strong>
              {displayedStreak} {displayedStreak === 1 ? "day" : "days"}
            </strong>
          </div>
          <div>
            <span className="meta">Archive checked</span>
            <strong>
              {solvedCount} / {PUZZLES.length}
            </strong>
          </div>
        </div>
        {!isToday && (
          <button type="button" className="desk-jump" onClick={() => openPuzzle(todayIndex)}>
            Return to today ({PUZZLES[todayIndex].folio})
          </button>
        )}
      </div>

      <div className="desk-primary">
      <section className="proof-sheet" aria-labelledby="proof-heading">
        <div className="proof-head">
          <h2 id="proof-heading">Spot the one altered detail</h2>
          <p className="proof-prompt">
            Three phrases in this archival sentence match the cited record. One phrase has been changed. Select the
            phrase that does not match the source.
          </p>
          <div className="tries-row" aria-label={`Tries remaining: ${finished ? 0 : triesRemaining} of ${MAX_TRIES}`}>
            <span className="meta">
              {finished
                ? finished.won
                  ? `Caught in ${finished.tries} ${finished.tries === 1 ? "try" : "tries"}`
                  : "Record revealed"
                : `${triesRemaining} of ${MAX_TRIES} tries remaining`}
            </span>
            <span className="tries-pips" aria-hidden="true">
              {Array.from({ length: MAX_TRIES }).map((_, idx) => {
                let state = "open";
                if (finished?.won && idx === finished.tries - 1) state = "caught";
                else if (idx < (finished ? finished.tries : checked.length)) state = "spent";
                return <span key={idx} className={`pip ${state}`} />;
              })}
            </span>
          </div>
        </div>

        <div className="proof-segments" role="group" aria-label="Archival sentence phrases">
          {puzzle.segments.map((segment, idx) => {
            const isVerifiedGuess = checked.includes(idx);
            const isAlteredReveal = Boolean(finished) && idx === puzzle.alteredIndex;
            const isDisabled = Boolean(finished) || isVerifiedGuess;
            const stateClass = isAlteredReveal
              ? "is-altered"
              : isVerifiedGuess
                ? "is-verified"
                : finished
                  ? "is-settled"
                  : "is-open";

            return (
              <button
                key={`${puzzle.id}-${idx}`}
                type="button"
                className={`proof-phrase ${stateClass}`}
                aria-disabled={isDisabled ? "true" : undefined}
                aria-pressed={isVerifiedGuess || isAlteredReveal ? "true" : "false"}
                onClick={() => selectSegment(idx)}
              >
                <span className="phrase-index" aria-hidden="true">
                  0{idx + 1}
                </span>
                <span className="phrase-copy">{segment}</span>
                {isVerifiedGuess && <span className="phrase-tag">Verified in record</span>}
                {isAlteredReveal && <span className="phrase-tag">Altered detail</span>}
              </button>
            );
          })}
        </div>

        <p className="desk-live" role="status" aria-live="polite">
          {statusMessage}
        </p>

        {!finished && checked.length > 0 && (
          <div className="proof-actions">
            <button type="button" className="desk-secondary" onClick={revealRecord}>
              Show the public record
            </button>
          </div>
        )}
      </section>

      {finished && (
        <section className="correction-reveal" aria-labelledby="reveal-heading">
          <div className="reveal-stamp">
            <span className="eyebrow">
              {finished.won ? `Correction logged (${puzzle.folio})` : `Public record (${puzzle.folio})`}
            </span>
            <h2 id="reveal-heading">{finished.won ? "You caught the edit." : "Here is the verified record."}</h2>
          </div>

          <dl className="correction-diff">
            <div>
              <dt>Altered in proof</dt>
              <dd className="diff-wrong">{puzzle.segments[puzzle.alteredIndex]}</dd>
            </div>
            <div>
              <dt>Actual public record</dt>
              <dd className="diff-right">{puzzle.correctedSegment}</dd>
            </div>
          </dl>

          <figure className="record-quote">
            <blockquote cite={puzzle.sourceUrl}>
              <p>{puzzle.realSentence}</p>
            </blockquote>
            <figcaption>
              Source: <cite><a href={puzzle.sourceUrl}>{puzzle.sourceTitle}</a></cite>, {puzzle.sourcePublisher} (
              {puzzle.sourceDate}).
            </figcaption>
          </figure>

          <p className="record-note">{puzzle.note}</p>

          <div className="reveal-links">
            <a className="action" href={`/dispatches/${puzzle.essaySlug}/`}>
              Read the full dispatch
            </a>
            <button type="button" className="desk-secondary" onClick={openNextUnsolved}>
              Next archival check
            </button>
          </div>

          <div className="share-card-box">
            <div className="share-card-head">
              <span className="meta">Spoiler-free result card</span>
              <span className="copy-wrap">
                <button
                  ref={copyButtonRef}
                  type="button"
                  className="copy-card-btn"
                  {...({ command: "--copy", commandfor: sharePreId } as Record<string, string>)}
                >
                  Copy result card
                </button>
                <span ref={copyTipRef} className="copy-tip" role="status" />
              </span>
            </div>
            <pre id={sharePreId} className="share-card-pre" tabIndex={0} role="region" aria-label="Result card text">
              <code>{shareText}</code>
            </pre>
          </div>
        </section>
      )}

      </div>

      <section className="correction-archive" aria-labelledby="archive-heading">
        <div className="archive-head">
          <div>
            <span className="eyebrow">30 verified files</span>
            <h2 id="archive-heading">Archive of public records</h2>
          </div>
          <p className="archive-note">
            Your streak and 30-file archive stay locally in this browser with no account or login. The site uses Google
            Analytics on ironicineptocracy.com to count puzzle plays.
          </p>
        </div>

        <div className="archive-filters" role="group" aria-label="Filter archive by essay topic">
          {CORRECTION_TOPICS.map((t) => (
            <button
              key={t.slug}
              type="button"
              className="filter-pill"
              aria-pressed={topicFilter === t.slug ? "true" : "false"}
              onClick={() => setTopicFilter(t.slug)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <ol className="archive-grid">
          {filteredPuzzles.map(({ item, idx }) => {
            const saved = progress.solved[item.id];
            const current = idx === activeIndex;
            const today = idx === todayIndex;
            const todayRec = today ? dailyRecordForDate(progress, todayKey, item.id) : null;
            const doneState = today ? todayRec : saved;
            const stateLabel = today
              ? todayRec
                ? todayRec.won
                  ? "Today: Caught"
                  : "Today: Reviewed"
                : "Today"
              : saved
                ? saved.won
                  ? "Caught"
                  : "Reviewed"
                : "Open";
            return (
              <li key={item.id}>
                <button
                  type="button"
                  className={`archive-cell ${current ? "is-current" : ""} ${doneState ? (doneState.won ? "is-won" : "is-reviewed") : ""}`}
                  aria-current={current ? "true" : undefined}
                  onClick={() => openPuzzle(idx)}
                >
                  <span className="cell-folio">{item.folio}</span>
                  <span className="cell-topic">{item.topic}</span>
                  <span className="cell-state">{stateLabel}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
