import type { Flag, ToneRead } from "./types";

/**
 * A small rule-based tone check, used when the live model isn't reachable
 * (no API key, rate limit, network). It keeps the prototype usable offline and
 * is honest about it: confidence is always "low".
 */
type Rule = { re: RegExp; read: string; why: string; swap: (m: string) => string };

const RULES: Rule[] = [
  { re: /per my last email/i, read: "May read as passive-aggressive", why: "It's a well-known way of saying \u201cyou didn't read my email.\u201d", swap: () => "As I mentioned earlier" },
  { re: /\bstill (isn't|hasn't|haven't|aren't|not)\b/i, read: "May read as blame", why: "\u201cStill\u201d suggests they've let you down repeatedly.", swap: (m) => m.replace(/still\s+/i, "") + " yet" },
  { re: /\bjust (get|do|send|fix|tell|make)\b/i, read: "May sound impatient", why: "\u201cJust\u201d can make a request sound like it should have been obvious.", swap: (m) => {
    const rest = m.replace(/^just\s+/i, "");
    return m[0] === "J" ? rest[0].toUpperCase() + rest.slice(1) : rest;
  } },
  { re: /\bASAP\b/, read: "May feel like pressure", why: "It signals urgency without giving a real time to plan around.", swap: () => "by end of day if you can" },
  { re: /,?\s*ok\?/i, read: "May sound curt", why: "A trailing \u201cok?\u201d can read as a demand for agreement.", swap: () => "." },
  { re: /\bI need an answer\b/i, read: "May read as a demand", why: "It puts the pressure on them without saying why it matters.", swap: () => "Could you let me know where this stands" },
  { re: /\bwhy (didn't|haven't|hasn't|don't) you\b/i, read: "May feel accusatory", why: "Questions that start this way often put people on the defensive.", swap: () => "Could you help me understand why you didn't" },
  { re: /\bhonestly,?\s/i, read: "May signal criticism is coming", why: "\u201cHonestly\u201d often braces the reader for something negative.", swap: () => "" },
  { re: /\bobviously\b/i, read: "May sound condescending", why: "It suggests the reader should already know.", swap: () => "" },
  { re: /\bnot working for me\b/i, read: "May feel dismissive", why: "It closes the topic without saying what would work.", swap: () => "not quite there for me yet. Could we talk through the goal?" },
  { re: /\bway more than everyone else\b/i, read: "May read as a complaint about others", why: "Comparing yourself to the team can make the reader defend them.", swap: () => "at capacity right now" },
  { re: /!{2,}/, read: "May feel like shouting", why: "Stacked exclamation marks raise the volume.", swap: () => "!" },
  { re: /\b(?!ASAP\b)[A-Z]{4,}\b/, read: "May feel like shouting", why: "Words in capitals read as raised voice.", swap: (m) => m.toLowerCase() },
];

const WARM = /\b(thanks|thank you|please|appreciate|happy to|no rush|hope you)\b/i;

export function quickRead(message: string, reader: string): ToneRead {
  const flags: Flag[] = [];
  for (const r of RULES) {
    if (flags.length >= 4) break;
    const m = message.match(r.re);
    if (!m) continue;
    const quote = m[0].trim();
    if (!quote || flags.some((f) => f.quote.includes(quote) || quote.includes(f.quote))) continue;
    flags.push({ quote, read: r.read, why: r.why, swap: r.swap(quote) });
  }

  const warmBoost = WARM.test(message) ? 20 : 0;
  const pressure = Math.min(95, 20 + flags.length * 20);
  const warmth = Math.max(5, Math.min(90, 60 - flags.length * 14 + warmBoost));
  const formal = /client|leader|manager/.test(reader) ? 55 : 35;

  let rewrite = message;
  for (const f of flags) rewrite = rewrite.replace(f.quote, f.swap);
  rewrite = rewrite.replace(/\s+([.,!?])/g, "$1").replace(/\.{2,}/g, ".").replace(/ {2,}/g, " ").trim();

  const overall =
    flags.length === 0
      ? "Nothing here looks likely to sting. It should land the way you mean it."
      : flags.length === 1
        ? `One phrase might land harder than you intend with ${reader}.`
        : `A few phrases might land harder than you intend with ${reader}.`;

  return {
    overall,
    confidence: "low",
    dims: { warmth, clarity: 65, pressure, formality: formal },
    works: flags.length ? ["It's clear what you're asking for"] : ["It reads clearly", "Nothing feels pushy"],
    flags,
    rewrite,
  };
}
