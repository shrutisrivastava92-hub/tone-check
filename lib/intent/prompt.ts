import type { FlagKind, IntentCheck, PointStatus } from "./types";

export const INTENT_SYSTEM = `You compare what a person meant to say with a draft an AI wrote for them. The person's intent is the source of truth.

Find where the draft departs from it:
- ADDED: anything the person never said, especially promises, deadlines, commitments, apologies, offers and facts.
- CHANGED: a no softened into a maybe, urgency shifted, a request turned into an offer.
- DROPPED: points from the intent that are missing.
Also note up to 2 stock phrases that make it sound machine-written. Be specific and plain. Don't judge style beyond that.

Return JSON only, in this shape:
{"verdict":"one or two plain sentences: does the draft say what they meant, and what's the biggest problem?","points":[{"point":"each distinct point in the intent, short","status":"kept|changed|dropped","note":"one short sentence on how the draft handles it"}],"flags":[{"kind":"added|changed|generic","quote":"an exact substring copied from the draft","why":"one short sentence on why it matters to the reader","fix":"replacement text in the person's plain voice, or an empty string to remove it"}],"fixed":"the draft revised to say exactly what they meant: keep the greeting and sign-off, cut padding and additions, add dropped points, aim near the intent's length plus a greeting"}
Order flags: added first, then changed, then generic. At most 5 flags, and quotes must not overlap. If no intent is given, return an empty points list and only generic flags. If the draft says what they meant, say so and return no added or changed flags.`;

export const intentUserPrompt = (intent: string, draft: string) =>
  `Intent:\n"""\n${intent || "(not given)"}\n"""\n\nDraft:\n"""\n${draft}\n"""`;

const str = (s: unknown, max = 400) => (typeof s === "string" ? s.slice(0, max) : "");
const KINDS: FlagKind[] = ["added", "changed", "generic"];
const STATUSES: PointStatus[] = ["kept", "changed", "dropped"];

/** Parse and sanitize the model's reply. Flags must quote real text from the draft. */
export function parseIntentCheck(raw: string, draft: string): IntentCheck {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("No JSON in model reply");
  const j = JSON.parse(raw.slice(start, end + 1));
  return {
    verdict: str(j.verdict, 400),
    points: (Array.isArray(j.points) ? j.points : [])
      .filter((p: Record<string, unknown>) => STATUSES.includes(p?.status as PointStatus))
      .slice(0, 6)
      .map((p: Record<string, unknown>) => ({ point: str(p.point, 160), status: p.status as PointStatus, note: str(p.note, 240) })),
    flags: (Array.isArray(j.flags) ? j.flags : [])
      .filter((f: Record<string, unknown>) => KINDS.includes(f?.kind as FlagKind) && typeof f.quote === "string" && f.quote && draft.includes(f.quote))
      .slice(0, 5)
      .map((f: Record<string, unknown>) => ({ kind: f.kind as FlagKind, quote: f.quote as string, why: str(f.why, 240), fix: str(f.fix, 400) })),
    fixed: str(j.fixed, 4000),
  };
}
