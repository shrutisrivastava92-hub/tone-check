"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { quickRead } from "@/lib/heuristic";
import { findSpans } from "@/lib/spans";
import { decide, SENSITIVITY, type Decision, type Sensitivity } from "@/lib/trigger";
import type { ToneRead } from "@/lib/types";

type Recipient = { id: string; name: string; email: string; reader: string; relation: string };

const RECIPIENTS: Recipient[] = [
  { id: "priya", name: "Priya Shah", email: "priya@example.com", reader: "my manager", relation: "your manager" },
  { id: "team", name: "Design team", email: "design-team@example.com", reader: "a teammate", relation: "your team" },
  { id: "alex", name: "Alex Moreno", email: "alex@example.com", reader: "a client", relation: "a client" },
  { id: "sam", name: "Sam", email: "sam@example.com", reader: "a friend", relation: "a friend" },
];

const DRAFTS: Record<string, { subject: string; body: string }> = {
  priya: { subject: "Q1 roadmap", body: "Just following up again since I haven't heard back. Per my last email, I need an answer on the roadmap by Friday." },
  team: { subject: "Deck", body: "Hey, I noticed the deck still isn't done. I needed it yesterday. Just get it to me ASAP, ok?" },
  alex: { subject: "Homepage feedback", body: "Honestly the design feels a bit off. Not sure what you were going for but it's not working for me." },
  sam: { subject: "Saturday", body: "Thanks for organizing Saturday! Happy to bring snacks, just tell me what you need." },
};

type Phase = "compose" | "checking" | "nudge" | "review" | "sent";
type Source = "live" | "quick";

async function getRead(message: string, reader: string): Promise<{ read: ToneRead; source: Source }> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const res = await fetch("/api/read", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, reader, goal: "professional" }),
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(String(res.status));
    return { read: (await res.json()) as ToneRead, source: "live" };
  } catch {
    // No key, rate limited, offline or slow: fall back so Send never gets stuck.
    return { read: quickRead(message, reader), source: "quick" };
  } finally {
    clearTimeout(timer);
  }
}

export default function ComposeNudge() {
  const [to, setTo] = useState<Recipient>(RECIPIENTS[1]);
  const [subject, setSubject] = useState(DRAFTS.team.subject);
  const [body, setBody] = useState(DRAFTS.team.body);
  const [phase, setPhase] = useState<Phase>("compose");
  const [sensitivity, setSensitivity] = useState<Sensitivity>("sting");
  const [read, setRead] = useState<ToneRead | null>(null);
  const [source, setSource] = useState<Source | null>(null);
  const [decision, setDecision] = useState<Decision | null>(null);
  const [swapped, setSwapped] = useState<Set<number>>(new Set());
  const [dismissals, setDismissals] = useState<Record<string, number>>({});
  const [quiet, setQuiet] = useState<Set<string>>(new Set());
  const [sentNote, setSentNote] = useState("");
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const nudgeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (phase === "nudge") nudgeRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [phase]);

  const spans = useMemo(() => (read && phase === "review" ? findSpans(body, read, swapped) : []), [read, body, swapped, phase]);
  const topFlag = read?.flags[0];
  const timesIgnored = dismissals[to.id] ?? 0;

  function pickRecipient(id: string) {
    const r = RECIPIENTS.find((x) => x.id === id)!;
    // Only swap in the sample draft if you haven't written your own message.
    const untouched = body === DRAFTS[to.id].body || !body.trim();
    setTo(r);
    if (untouched) {
      setSubject(DRAFTS[id].subject);
      setBody(DRAFTS[id].body);
    }
    reset();
  }

  function reset() {
    setPhase("compose");
    setRead(null);
    setDecision(null);
    setSwapped(new Set());
  }

  function send(note: string) {
    setSentNote(note);
    setPhase("sent");
  }

  async function onSend() {
    if (!body.trim()) return;
    if (phase === "review") return send("Sent after review.");
    if (quiet.has(to.id)) {
      setDecision({ nudge: false, reasons: [], rule: `Checks are off for ${to.name}` });
      return send(`Sent without a check. You turned checks off for ${to.name}.`);
    }
    if (sensitivity === "never") {
      setDecision(decide({ overall: "", confidence: "low", dims: { warmth: 0, clarity: 0, pressure: 0, formality: 0 }, works: [], flags: [], rewrite: "" }, "never"));
      return send("Sent without a check.");
    }
    setPhase("checking");
    const { read: r, source: s } = await getRead(body, to.reader);
    const d = decide(r, sensitivity);
    setRead(r);
    setSource(s);
    setDecision(d);
    setSwapped(new Set());
    if (d.nudge) setPhase("nudge");
    else send("Sent. Tone looked good, so there was nothing to interrupt you with.");
  }

  function sendAnyway() {
    setDismissals((d) => ({ ...d, [to.id]: (d[to.id] ?? 0) + 1 }));
    send("Sent as you wrote it.");
  }

  function applySwap(i: number) {
    if (!read) return;
    const f = read.flags[i];
    setBody((b) => b.replace(f.quote, f.swap));
    setSwapped((s) => new Set(s).add(i));
  }

  function applyAll() {
    if (!read) return;
    setBody(read.rewrite);
    setSwapped(new Set(read.flags.map((_, i) => i)));
  }

  const preview: React.ReactNode[] = [];
  let pos = 0;
  for (const s of spans) {
    preview.push(body.slice(pos, s.start));
    preview.push(
      <mark key={`${s.index}-${s.start}`} className={s.swapped ? "done" : ""}>
        {body.slice(s.start, s.end)}
      </mark>,
    );
    pos = s.end;
  }
  preview.push(body.slice(pos));

  return (
    <main className="wrap nudge-app">
      <section className="mail" aria-label="Compose a message">
        <div className="mail-top">
          <span>New message</span>
          <span className="dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        </div>

        {phase === "sent" ? (
          <div className="sent" role="status">
            <h2>Message sent</h2>
            <p>{sentNote}</p>
            <div className="sent-preview">
              <p>
                <strong>To:</strong> {to.name}
              </p>
              <p className="sent-body">{body}</p>
            </div>
            <div className="tools">
              <button onClick={() => setPhase("compose")}>Undo send</button>
              <button
                className="go"
                onClick={() => {
                  setSubject("");
                  setBody("");
                  reset();
                }}
              >
                Write another
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="field">
              <label htmlFor="to">To</label>
              <select id="to" value={to.id} onChange={(e) => pickRecipient(e.target.value)} disabled={phase === "checking"}>
                {RECIPIENTS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.relation})
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="subj">Subject</label>
              <input id="subj" value={subject} onChange={(e) => setSubject(e.target.value)} />
            </div>
            <textarea
              id="body"
              ref={bodyRef}
              aria-label="Message"
              value={body}
              onChange={(e) => {
                setBody(e.target.value);
                if (phase === "nudge") setPhase("compose");
              }}
              readOnly={phase === "checking"}
            />

            {phase === "review" && read && (
              <div className="review">
                <div className="preview">{preview}</div>
                {read.flags.map((f, i) => (
                  <div key={`${f.quote}-${i}`} className={`flag mini${swapped.has(i) ? " done" : ""}`}>
                    <p className="rd">
                      <q>{f.quote}</q> {f.read.toLowerCase()}
                    </p>
                    <p className="why">{f.why}</p>
                    {!swapped.has(i) && f.swap && (
                      <button onClick={() => applySwap(i)}>
                        {f.action ?? (f.swap.trim().length <= 1 ? "Remove it" : `Try: ${f.swap.length > 60 ? f.swap.slice(0, 57) + "\u2026" : f.swap}`)}
                      </button>
                    )}
                  </div>
                ))}
                {read.flags.length > 1 && swapped.size < read.flags.length && (
                  <button className="link" onClick={applyAll}>
                    Use the gentler version of the whole message
                  </button>
                )}
              </div>
            )}

            {phase === "nudge" && read && decision && (
              <div className="nudge" ref={nudgeRef} role="alertdialog" aria-labelledby="nudge-title">
                <p id="nudge-title" className="nudge-title">
                  This might land harder than you mean with {to.relation}.
                </p>
                {topFlag && (
                  <p className="nudge-why">
                    <q>{topFlag.quote}</q> {topFlag.read.charAt(0).toLowerCase() + topFlag.read.slice(1)}. {topFlag.why}
                  </p>
                )}
                <div className="tools">
                  <button className="go" onClick={() => setPhase("review")}>
                    Review {read.flags.length > 1 ? `${read.flags.length} phrases` : "it"}
                  </button>
                  <button onClick={sendAnyway}>Send anyway</button>
                </div>
                {timesIgnored >= 2 && (
                  <p className="backoff">
                    You&apos;ve sent anyway to {to.name} twice.{" "}
                    <button
                      className="link"
                      onClick={() => {
                        setQuiet((q) => new Set(q).add(to.id));
                        send(`Sent. Checks are now off for ${to.name}.`);
                      }}
                    >
                      Stop checking messages to {to.name}
                    </button>
                  </p>
                )}
              </div>
            )}

            <div className="mail-bar">
              <button className="send" onClick={onSend} disabled={phase === "checking" || !body.trim()}>
                {phase === "checking" ? "Checking tone\u2026" : "Send"}
              </button>
              {phase === "review" && (
                <button className="link" onClick={() => setPhase("compose")}>
                  Close review
                </button>
              )}
              <span className="draft-hint">Sample draft. Edit it, write your own, or pick another recipient.</span>
            </div>
          </>
        )}
      </section>

      <aside className="card behind" aria-label="Behind the nudge">
        <h2>Behind the nudge</h2>
        <p className="muted">This panel wouldn&apos;t exist in the product. It shows the decision the product makes when you press Send.</p>

        <fieldset>
          <legend>Nudge me</legend>
          {SENSITIVITY.map((s) => (
            <label key={s.id} className="radio">
              <input type="radio" name="sens" value={s.id} checked={sensitivity === s.id} onChange={() => setSensitivity(s.id)} />
              <span>
                {s.label}
                <small>{s.hint}</small>
              </span>
            </label>
          ))}
        </fieldset>

        <h3>Last check</h3>
        {!decision ? (
          <p className="muted">Press Send to see what happens.</p>
        ) : (
          <>
            <p className={`verdict ${decision.nudge ? "hot" : ""}`}>{decision.nudge ? "Interrupted" : "Stayed quiet"}</p>
            <p className="muted">{decision.rule}</p>
            {decision.reasons.length > 0 && (
              <ul className="works">
                {decision.reasons.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            )}
            {read && (
              <div className="dims compact">
                {(["pressure", "warmth"] as const).map((k) => (
                  <div className="dim" key={k}>
                    <div className="top">
                      <span>{k === "pressure" ? "Pressure" : "Warmth"}</span>
                      <span>{read.dims[k]}</span>
                    </div>
                    <div className="bar">
                      <i className={k === "pressure" && read.dims[k] > 66 ? "hot" : ""} style={{ width: `${read.dims[k]}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
            {source && (
              <p className="muted small">
                {source === "live" ? "Read by Claude." : "Quick offline check (rule-based), so treat it as a rough guess."}
              </p>
            )}
          </>
        )}
        {(Object.keys(dismissals).length > 0 || quiet.size > 0) && (
          <>
            <h3>What it has learned</h3>
            <ul className="works">
              {RECIPIENTS.filter((r) => dismissals[r.id] || quiet.has(r.id)).map((r) => (
                <li key={r.id}>
                  {r.name}: sent anyway {dismissals[r.id] ?? 0}×{quiet.has(r.id) ? ", checks off" : ""}
                </li>
              ))}
            </ul>
          </>
        )}
      </aside>
    </main>
  );
}
