"use client";

import { useMemo, useRef, useState } from "react";
import { INTENT_DEMO, INTENT_EXAMPLES } from "@/lib/intent/examples";
import { offlineIntentCheck } from "@/lib/intent/offline";
import type { IntentCheck } from "@/lib/intent/types";

const KIND = { added: "Added", changed: "Changed", generic: "Stock phrase" } as const;
const STATUS = { kept: "Kept", changed: "Changed", dropped: "Dropped" } as const;
type Mode = "sample" | "live" | "offline";

const countWords = (s: string) => (s.trim().match(/\S+/g) ?? []).length;
const clean = (t: string) =>
  t
    .replace(/[ \t]{2,}/g, " ")
    .replace(/ +([.,!?])/g, "$1")
    .replace(/,\s*\./g, ".")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/(^|[.!?]\s+)([a-z])/g, (_, p, c) => p + c.toUpperCase());

async function runCheck(intent: string, draft: string): Promise<{ check: IntentCheck; mode: Mode }> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000);
  try {
    const res = await fetch("/api/intent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ intent, draft }),
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(String(res.status));
    return { check: (await res.json()) as IntentCheck, mode: "live" };
  } catch {
    return { check: offlineIntentCheck(intent, draft), mode: "offline" };
  } finally {
    clearTimeout(timer);
  }
}

export default function IntentChecker() {
  const [intent, setIntent] = useState(INTENT_EXAMPLES[0].intent);
  const [draft, setDraft] = useState(INTENT_EXAMPLES[0].draft);
  const [check, setCheck] = useState<IntentCheck>(INTENT_DEMO);
  const [checkedFor, setCheckedFor] = useState<[string, string] | null>([INTENT_EXAMPLES[0].intent, INTENT_EXAMPLES[0].draft]);
  const [mode, setMode] = useState<Mode>("sample");
  const [active, setActive] = useState(-1);
  const [history, setHistory] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const flagRefs = useRef<(HTMLDivElement | null)[]>([]);

  const stale = checkedFor !== null && (checkedFor[0] !== intent || checkedFor[1] !== draft);
  const wi = countWords(intent);
  const wd = countWords(draft);
  const ratio = wi ? wd / wi : 0;
  const maxWords = Math.max(wi, wd, 1);
  const missing = check.points.filter((p) => p.status !== "kept");

  const spans = useMemo(() => {
    const out: { start: number; end: number; i: number }[] = [];
    check.flags.forEach((f, i) => {
      const at = f.quote ? draft.indexOf(f.quote) : -1;
      if (at > -1 && !out.some((s) => at < s.end && at + f.quote.length > s.start)) out.push({ start: at, end: at + f.quote.length, i });
    });
    return out.sort((a, b) => a.start - b.start);
  }, [check, draft]);

  function editDraft(next: string) {
    setHistory((h) => [...h, draft]);
    setDraft(next);
  }

  function undo() {
    if (!history.length) return;
    setDraft(history[history.length - 1]);
    setHistory(history.slice(0, -1));
    setCheckedFor(null);
  }

  function focusFlag(i: number) {
    setActive(i);
    flagRefs.current[i]?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  function applyFix(i: number) {
    const f = check.flags[i];
    const next = clean(draft.replace(f.quote, f.fix)).trim();
    editDraft(next);
    setCheck((c) => ({ ...c, flags: c.flags.filter((_, j) => j !== i) }));
    setCheckedFor([intent, next]);
    setActive(-1);
  }

  function keep(i: number) {
    setCheck((c) => ({ ...c, flags: c.flags.filter((_, j) => j !== i) }));
    setActive(-1);
  }

  function loadExample(i: number) {
    const e = INTENT_EXAMPLES[i];
    setHistory((h) => [...h, draft]);
    setIntent(e.intent);
    setDraft(e.draft);
    setActive(-1);
  }

  async function onCheck() {
    if (!draft.trim() || loading) return;
    setLoading(true);
    const { check: c, mode: m } = await runCheck(intent.trim(), draft.trim());
    setCheck(c);
    setMode(m);
    setCheckedFor([intent, draft]);
    setHistory([]);
    setActive(-1);
    setLoading(false);
  }

  function applyFixed() {
    if (!check.fixed) return;
    editDraft(check.fixed);
    setCheck((c) => ({ ...c, flags: [] }));
    setCheckedFor(null);
  }

  async function copyFixed() {
    try {
      await navigator.clipboard.writeText(check.fixed);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard refused: the text is on screen to select */
    }
  }

  const preview: React.ReactNode[] = [];
  let pos = 0;
  for (const s of spans) {
    const f = check.flags[s.i];
    preview.push(draft.slice(pos, s.start));
    preview.push(
      <mark
        key={`${s.i}-${s.start}`}
        tabIndex={0}
        role="button"
        aria-label={`${KIND[f.kind]}: ${f.why}`}
        className={[f.kind === "generic" ? "generic" : "", s.i === active ? "on" : ""].join(" ").trim()}
        onClick={() => focusFlag(s.i)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            focusFlag(s.i);
          }
        }}
      >
        {draft.slice(s.start, s.end)}
      </mark>,
    );
    pos = s.end;
  }
  preview.push(draft.slice(pos));

  const statusLine =
    mode === "sample"
      ? 'Sample check, shown so you can explore. Paste your own and press "Check the draft".'
      : mode === "live"
        ? "Live check by Claude. It's a second opinion, so trust what you meant."
        : "Free offline check. It looks for promises, apologies, new details, a softened no, missing points and padding, but it can't read meaning the way an AI can.";

  return (
    <main className="wrap ic">
      <section className="card ic-in" aria-label="Your intent and the draft">
        <div className="chips" aria-label="Try an example">
          {INTENT_EXAMPLES.map((e, i) => (
            <button key={e.label} onClick={() => loadExample(i)}>
              {e.label}
            </button>
          ))}
        </div>
        <label htmlFor="intent">
          What you meant <span>(a line or two, in your own words)</span>
        </label>
        <textarea id="intent" className="ic-intent" value={intent} onChange={(e) => setIntent(e.target.value)} maxLength={1000} />
        <label htmlFor="draft" className="ic-gap">
          What the AI wrote
        </label>
        <textarea id="draft" className="ic-draft" value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={4000} />
        <div className="tools">
          <button className="go" onClick={onCheck} disabled={loading || !draft.trim()}>
            {loading ? "Checking\u2026" : "Check the draft"}
          </button>
          <button onClick={undo} disabled={!history.length}>
            Undo
          </button>
        </div>
      </section>

      <section className="card ic-out" aria-label="What changed" aria-live="polite" aria-busy={loading}>
        {stale && <p className="stale">You&apos;ve edited the text since this check. Check again to refresh.</p>}
        <h2 className="ic-label">The short version</h2>
        <p className="ic-verdict">{check.verdict}</p>

        <div className="ic-len">
          {(
            [
              ["Your intent", wi, false],
              ["The draft", wd, ratio >= 2.5],
            ] as const
          ).map(([name, n, hot]) => (
            <div className="ic-row" key={name}>
              <b>{name}</b>
              <div className="bar">
                <i className={hot ? "hot" : ""} style={{ width: `${Math.max(2, (n / maxWords) * 100)}%` }} />
              </div>
              <span>{n} words</span>
            </div>
          ))}
          {wi > 0 && (
            <p className="ic-lennote">
              {ratio >= 2.5
                ? `${ratio.toFixed(1)}\u00d7 longer than what you meant. Your reader pays for the difference.`
                : ratio >= 1.5
                  ? `${ratio.toFixed(1)}\u00d7 longer than your intent. Reasonable for a full message.`
                  : "About the length of what you meant."}
            </p>
          )}
        </div>

        <h3>Your points</h3>
        <ul className="ic-pts">
          {check.points.length ? (
            check.points.map((p) => (
              <li key={p.point}>
                <span className={`tag t-${p.status}`}>{STATUS[p.status]}</span>
                <p>{p.point}</p>
                <p className="note">{p.note}</p>
              </li>
            ))
          ) : (
            <li>
              <p className="empty">Add a line about what you meant to see each point checked.</p>
            </li>
          )}
        </ul>

        <h3>In the draft</h3>
        <div className="preview">{draft ? preview : <span className="empty">Paste a draft to see it here.</span>}</div>
        {spans.length > 0 && <p className="hint">Pink: added or changed. Dashed: stock phrasing. Tap one to see why.</p>}

        <h3>What to look at</h3>
        {check.flags.length === 0 ? (
          <p className="empty">Nothing added or changed. This says what you meant.</p>
        ) : (
          check.flags.map((f, i) => (
            <div
              key={`${f.quote}-${i}`}
              ref={(el) => {
                flagRefs.current[i] = el;
              }}
              className={`flag${i === active ? " on" : ""}`}
            >
              <span className={`tag t-${f.kind}`}>{KIND[f.kind]}</span>
              <q className="ic-q">{f.quote}</q>
              <p className="ic-why">{f.why}</p>
              <div className="tools">
                <button onClick={() => applyFix(i)}>{f.fix ? `Use: ${f.fix.length > 70 ? f.fix.slice(0, 67) + "\u2026" : f.fix}` : "Remove it"}</button>
                <button onClick={() => keep(i)}>Keep it</button>
              </div>
            </div>
          ))
        )}

        <h3>{mode === "offline" ? "With the flagged lines removed" : "Closer to what you meant"}</h3>
        <div className="ic-fixed">{check.fixed}</div>
        {mode === "offline" && missing.length > 0 && (
          <p className="ic-missing">
            Still to say in your own words: {missing.map((p) => p.point).join("; ")}.
          </p>
        )}
        <div className="tools">
          <button onClick={applyFixed}>Use this version</button>
          <button onClick={copyFixed}>{copied ? "Copied" : "Copy"}</button>
        </div>
        <p className="sample" role="status">
          {statusLine}
        </p>
      </section>
    </main>
  );
}
