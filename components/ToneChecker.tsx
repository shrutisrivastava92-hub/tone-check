"use client";

import { useMemo, useRef, useState } from "react";
import { DEMO_READ } from "@/lib/demo";
import { GOALS, LIMITS, PRESETS, READERS } from "@/lib/options";
import type { ToneRead } from "@/lib/types";

const DIMS = [
  ["warmth", "Warmth"],
  ["clarity", "Clarity"],
  ["pressure", "Pressure"],
  ["formality", "Formality"],
] as const;

const level = (v: number) => (v < 34 ? "low" : v < 67 ? "medium" : "high");

type Span = { start: number; end: number; index: number; swapped: boolean };

/** Find non-overlapping ranges in the message for each flag (or its swap, once applied). */
function findSpans(text: string, read: ToneRead, swapped: Set<number>): Span[] {
  const spans: Span[] = [];
  const overlaps = (a: number, b: number) => spans.some((s) => a < s.end && b > s.start);
  read.flags.forEach((f, index) => {
    const isSwapped = swapped.has(index);
    const needle = isSwapped ? f.swap : f.quote;
    const at = needle ? text.indexOf(needle) : -1;
    if (at > -1 && !overlaps(at, at + needle.length)) spans.push({ start: at, end: at + needle.length, index, swapped: isSwapped });
  });
  return spans.sort((a, b) => a.start - b.start);
}

export default function ToneChecker() {
  const [message, setMessage] = useState(PRESETS[0].text);
  const [reader, setReader] = useState<string>(READERS[0]);
  const [goal, setGoal] = useState<string>(GOALS[0]);
  const [read, setRead] = useState<ToneRead>(DEMO_READ);
  const [readFor, setReadFor] = useState<string | null>(PRESETS[0].text);
  const [isSample, setIsSample] = useState(true);
  const [active, setActive] = useState(-1);
  const [swapped, setSwapped] = useState<Set<number>>(new Set());
  const [history, setHistory] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const flagRefs = useRef<(HTMLDivElement | null)[]>([]);

  const spans = useMemo(() => findSpans(message, read, swapped), [message, read, swapped]);
  const stale = readFor !== null && message !== readFor && swapped.size === 0;

  function edit(next: string) {
    setHistory((h) => [...h, message]);
    setMessage(next);
  }

  function undo() {
    if (!history.length) return;
    setMessage(history[history.length - 1]);
    setHistory(history.slice(0, -1));
    setSwapped(new Set());
    setReadFor(null);
  }

  function focusFlag(i: number) {
    setActive(i);
    flagRefs.current[i]?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  function applySwap(i: number) {
    const f = read.flags[i];
    edit(message.replace(f.quote, f.swap));
    setSwapped((s) => new Set(s).add(i));
    setActive(-1);
    setReadFor(null);
  }

  function keepMine(i: number) {
    setRead((r) => ({ ...r, flags: r.flags.filter((_, j) => j !== i) }));
    setSwapped((s) => new Set([...s].filter((x) => x !== i).map((x) => (x > i ? x - 1 : x))));
    setActive(-1);
  }

  function applyRewrite() {
    if (!read.rewrite) return;
    edit(read.rewrite);
    setRead((r) => ({ ...r, flags: [] }));
    setSwapped(new Set());
    setReadFor(read.rewrite + "\u0000"); // force the stale banner: this text hasn't been read yet
    setActive(-1);
  }

  async function copyRewrite() {
    try {
      await navigator.clipboard.writeText(read.rewrite);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setNote("Couldn't copy automatically. Select the text and copy it.");
    }
  }

  async function runRead() {
    const text = message.trim();
    if (!text || loading) return;
    setLoading(true);
    setNote(null);
    try {
      const res = await fetch("/api/read", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, reader, goal }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "That read didn't come through. Try again.");
      setRead(data as ToneRead);
      setReadFor(message);
      setIsSample(false);
      setSwapped(new Set());
      setHistory([]);
      setActive(-1);
    } catch (e) {
      setNote(e instanceof Error ? e.message : "That read didn't come through. Try again.");
    } finally {
      setLoading(false);
    }
  }

  // Build the highlighted preview from plain text segments. React escapes text, so no HTML injection.
  const preview: React.ReactNode[] = [];
  let pos = 0;
  for (const s of spans) {
    preview.push(message.slice(pos, s.start));
    preview.push(
      <mark
        key={`${s.index}-${s.start}`}
        tabIndex={0}
        role="button"
        aria-label={`Why this phrase stands out: ${read.flags[s.index].read}`}
        className={[s.swapped ? "done" : "", s.index === active ? "on" : ""].join(" ").trim()}
        onClick={() => focusFlag(s.index)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            focusFlag(s.index);
          }
        }}
      >
        {message.slice(s.start, s.end)}
      </mark>,
    );
    pos = s.end;
  }
  preview.push(message.slice(pos));

  return (
    <main className="wrap app">
      <section className="card" aria-label="Your message">
        <div className="row">
          <div>
            <label htmlFor="who">Who&apos;s reading it</label>
            <select id="who" value={reader} onChange={(e) => setReader(e.target.value)}>
              {READERS.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="goal">I want to sound</label>
            <select id="goal" value={goal} onChange={(e) => setGoal(e.target.value)}>
              {GOALS.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="chips" aria-label="Try an example">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              onClick={() => {
                edit(p.text);
                setSwapped(new Set());
                setActive(-1);
              }}
            >
              {p.label}
            </button>
          ))}
        </div>

        <label htmlFor="msg">Message</label>
        <textarea
          id="msg"
          value={message}
          maxLength={LIMITS.maxMessageChars}
          onChange={(e) => setMessage(e.target.value)}
        />
        <div className="tools">
          <button className="go" onClick={runRead} disabled={loading || !message.trim()}>
            {loading ? "Reading\u2026" : "Read the tone"}
          </button>
          <button onClick={undo} disabled={!history.length}>
            Undo
          </button>
        </div>

        <div className="preview" aria-live="polite">
          {message ? preview : <span className="empty">Your message will show here.</span>}
        </div>
        {spans.length > 0 && <p className="hint">Tap a highlighted phrase to see why it stands out.</p>}
      </section>

      <section className="card read" aria-label="How it might land" aria-busy={loading}>
        <h2>How it might land</h2>
        {stale && <p className="stale">You&apos;ve edited the message since this read. Read it again to refresh.</p>}
        <p className="overall">{read.overall}</p>
        <span className="conf">Confidence: {read.confidence}</span>

        <div className="dims">
          {DIMS.map(([key, name]) => {
            const v = read.dims[key];
            return (
              <div className="dim" key={key}>
                <div className="top">
                  <span>{name}</span>
                  <span>{level(v)}</span>
                </div>
                <div className="bar" role="meter" aria-label={name} aria-valuenow={v} aria-valuemin={0} aria-valuemax={100}>
                  <i className={key === "pressure" && v > 66 ? "hot" : ""} style={{ width: `${v}%` }} />
                </div>
              </div>
            );
          })}
        </div>

        {read.works.length > 0 && (
          <>
            <h3>What&apos;s already working</h3>
            <ul className="works">
              {read.works.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </>
        )}

        <h3>Phrases worth a second look</h3>
        {read.flags.length === 0 ? (
          <p className="empty">Nothing stands out. This should land the way you mean it.</p>
        ) : (
          read.flags.map((f, i) => (
            <div
              key={`${f.quote}-${i}`}
              ref={(el) => {
                flagRefs.current[i] = el;
              }}
              className={["flag", i === active ? "on" : "", swapped.has(i) ? "done" : ""].join(" ").trim()}
            >
              <q>{f.quote}</q>
              <p className="rd">{f.read}</p>
              <p className="why">{f.why}</p>
              {f.swap && <p className="swap">Try: {f.swap}</p>}
              <div className="tools">
                {swapped.has(i) ? (
                  <span className="hint">Swapped in</span>
                ) : (
                  <>
                    {f.swap && <button onClick={() => applySwap(i)}>Use this</button>}
                    <button onClick={() => keepMine(i)}>Keep mine</button>
                  </>
                )}
              </div>
            </div>
          ))
        )}

        <h3>A gentler version</h3>
        <div className="rewrite">{read.rewrite}</div>
        <div className="tools">
          <button onClick={applyRewrite}>Use this version</button>
          <button onClick={copyRewrite}>{copied ? "Copied" : "Copy"}</button>
        </div>

        <p className="sample" role="status">
          {note ?? (isSample ? 'Sample read, shown so you can explore. Press "Read the tone" for a live one.' : `Live read for ${reader}, aiming to sound ${goal}.`)}
        </p>
      </section>
    </main>
  );
}
