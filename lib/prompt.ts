import type { Confidence, ReadRequest, ToneRead } from "./types";

/**
 * The system prompt carries the feedback principles. The model's job is
 * narrow: describe likely reactions, point at exact words, offer swaps.
 */
export const SYSTEM_PROMPT = `You review how a message might feel to the person who receives it.

Principles:
- Be gentle, specific and non-judgmental. Describe likely reactions ("may read as..."), never label the writer.
- Name what already works before what doesn't.
- Every note must point at an exact phrase copied from the message.
- Suggestions are offers in the writer's own voice, not a new voice.
- If the message already lands well for this reader, say so and return no flags.

Return JSON only, no prose, in exactly this shape:
{"overall":"one plain sentence on how it might land","confidence":"low|medium|high","dims":{"warmth":0-100,"clarity":0-100,"pressure":0-100,"formality":0-100},"works":["up to 2 short things that already work"],"flags":[{"quote":"exact substring of the message, at most 12 words","read":"how it may come across, at most 8 words","why":"one short sentence","swap":"gentler replacement for the quote"}],"rewrite":"the full message lightly revised, same voice and similar length"}
At most 4 flags. Quotes must not overlap.`;

export function userPrompt({ message, reader, goal }: ReadRequest): string {
  return `Reader: ${reader}\nThe writer wants to sound: ${goal}\n\nMessage:\n"""\n${message}\n"""`;
}

const clamp = (n: unknown) => Math.max(0, Math.min(100, Math.round(Number(n) || 0)));
const str = (s: unknown, max = 400) => (typeof s === "string" ? s.slice(0, max) : "");

/** Parse and sanitize the model's reply so the UI never trusts raw output. */
export function parseRead(raw: string, message: string): ToneRead {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("No JSON in model reply");
  const j = JSON.parse(raw.slice(start, end + 1));

  const confidence: Confidence = ["low", "medium", "high"].includes(j.confidence) ? j.confidence : "medium";
  const flags = (Array.isArray(j.flags) ? j.flags : [])
    .map((f: Record<string, unknown>) => ({ quote: str(f.quote, 200), read: str(f.read, 80), why: str(f.why, 240), swap: str(f.swap, 300) }))
    // Drop notes whose quote isn't really in the message: a highlight must point at real words.
    .filter((f: { quote: string }) => f.quote && message.includes(f.quote))
    .slice(0, 4);

  return {
    overall: str(j.overall, 300),
    confidence,
    dims: {
      warmth: clamp(j.dims?.warmth),
      clarity: clamp(j.dims?.clarity),
      pressure: clamp(j.dims?.pressure),
      formality: clamp(j.dims?.formality),
    },
    works: (Array.isArray(j.works) ? j.works : []).map((w: unknown) => str(w, 120)).filter(Boolean).slice(0, 2),
    flags,
    rewrite: str(j.rewrite, 4000),
  };
}
