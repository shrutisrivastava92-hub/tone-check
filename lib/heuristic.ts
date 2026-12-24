import type { Flag, ToneRead } from "./types";

/**
 * A rule-based tone check, used when the live model isn't available (no API
 * key, rate limit, network). It keeps the prototype free and usable offline,
 * and it's honest about it: confidence is always "low".
 *
 * Each rule adds weight to "pressure". Heavy rules alone are enough to nudge;
 * lighter ones nudge when they stack up.
 */
type Rule = {
  re: RegExp;
  read: string;
  why: string;
  swap: (m: string) => string;
  /** Short button label when the swap alone would be confusing. */
  action?: string;
  weight: number;
};

const HEAVY = 45;
const MEDIUM = 30;
const LIGHT = 18;

const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const keepCase = (orig: string, next: string) => (/^[A-Z]/.test(orig) ? cap(next) : next);

const RULES: Rule[] = [
  // Heavy: judgments, attacks, orders.
  { re: /\byou (never|always)\b[^.?!\n]*/i, weight: HEAVY, read: "May feel like an attack", why: "\u201cNever\u201d and \u201calways\u201d make people defend themselves instead of listening.",
    swap: (m) => { const [, word, rest] = m.match(/you (never|always)\b(.*)/i) ?? []; return keepCase(m, word?.toLowerCase() === "never" ? `I don't always feel you${rest}` : `it sometimes feels like you${rest}`); } },
  { re: /\b(this is |that's |it's )?(completely |totally )?unacceptable\b/i, weight: HEAVY, read: "May feel like a verdict", why: "It judges the situation before hearing their side.", swap: (m) => keepCase(m, "this isn't working for me") },
  { re: /\b(fix|do|send|finish|change|update|redo) (it|this|that)( right)? (now|immediately)\b/i, weight: HEAVY, read: "May read as an order", why: "A bare command with \u201cnow\u201d leaves no room for their side.",
    swap: (m) => `Could you ${m.replace(/( right)? (now|immediately)$/i, "").toLowerCase()} today if possible` },
  { re: /\bwhy (is|are) (this|it|these|you) taking so long\b/i, weight: HEAVY, read: "May sound like frustration", why: "It asks for a reason but lands as a complaint.", swap: (m) => keepCase(m, "any update on timing") },
  { re: /\bwhy (didn't|haven't|hasn't|don't|won't|can't) you\b/i, weight: HEAVY, read: "May feel accusatory", why: "Questions that start this way often put people on the defensive.", swap: (m) => keepCase(m, "could you help me understand why you didn't") },
  { re: /\b(annoying|ridiculous|pathetic|useless|lazy|careless|sloppy|incompetent|stupid)\b/i, weight: HEAVY, read: "May feel like a personal judgment", why: "Labels like this land on the person, not the problem.", swap: () => "hard for me to work with" },
  { re: /^\s*(fine|whatever)\b\.?/im, weight: HEAVY, read: "May read as shutting down", why: "A one-word \u201cfine\u201d often sounds like frustration held back.", swap: () => "Okay." },
  { re: /\bdo whatever you want\b/i, weight: HEAVY, read: "May sound passive-aggressive", why: "It hands over the decision while signaling you disagree.", swap: (m) => keepCase(m, "let's go with your approach") },
  { re: /\bcalm down\b/i, weight: HEAVY, read: "May escalate things", why: "Telling someone to calm down rarely calms them down.", swap: (m) => keepCase(m, "let's take a breath") },
  { re: /\bper my last (email|message|note)\b/i, weight: HEAVY, read: "May read as passive-aggressive", why: "It's a well-known way of saying \u201cyou didn't read my email.\u201d", swap: (m) => keepCase(m, "as I mentioned earlier") },

  // Medium: pressure, scorekeeping, exasperation.
  { re: /\bI (already|just) (told|asked|said|mentioned)\b/i, weight: MEDIUM, read: "May sound like \u201cyou weren't listening\u201d", why: "Pointing out you've said it before can feel like scorekeeping.", swap: (m) => keepCase(m, "as I mentioned") },
  { re: /\bI asked for (it|this|that) (last week|yesterday|days ago|a week ago)\b/i, weight: MEDIUM, read: "May feel like keeping score", why: "It points at the delay rather than what you need next.", swap: (m) => keepCase(m, "I was hoping to have it by now") },
  { re: /\bI needed (it|this|that) (yesterday|last week)\b/i, weight: MEDIUM, read: "May feel like a guilt trip", why: "It points at a deadline that's passed without saying what happens now.", swap: (m) => keepCase(m, "I'd hoped to have it sooner, so I'm a bit tight on time") },
  { re: /\bI need an answer\b/i, weight: MEDIUM, read: "May read as a demand", why: "It puts the pressure on them without saying why it matters.", swap: (m) => keepCase(m, "could you let me know where this stands") },
  { re: /\bstill (isn't|hasn't|haven't|aren't|not|doesn't|don't)\b/i, weight: MEDIUM, read: "May read as blame", why: "\u201cStill\u201d suggests they've let you down repeatedly.", swap: (m) => m.replace(/still\s+/i, ""), action: "Drop the \u201cstill\u201d" },
  { re: /\bcan you (stop|not)\b/i, weight: MEDIUM, read: "May sound like a reprimand", why: "It frames the request as something they're doing wrong.", swap: (m) => keepCase(m, "would you mind not") },
  { re: /\b(right now|immediately|urgently)\b/i, weight: MEDIUM, read: "May add pressure", why: "Urgency words raise the temperature unless the reason is clear.", swap: () => "today if you can" },
  { re: /\bASAP\b/, weight: MEDIUM, read: "May feel like pressure", why: "It signals urgency without giving a real time to plan around.", swap: () => "by end of day if you can" },
  { re: /\bjust (get|do|send|fix|tell|make|finish)\b/i, weight: MEDIUM, read: "May sound impatient", why: "\u201cJust\u201d can make a request sound like it should have been obvious.", swap: (m) => keepCase(m, m.replace(/^just\s+/i, "")), action: "Drop the \u201cjust\u201d" },
  { re: /\b(seriously|really)\?+/i, weight: MEDIUM, read: "May sound exasperated", why: "It reads as disbelief at the other person.", swap: () => "", action: "Remove it" },
  { re: /\?!|!\?/, weight: MEDIUM, read: "May sound exasperated", why: "Mixed ?! reads as raised eyebrows.", swap: () => "?", action: "Use a plain \u201c?\u201d" },
  { re: /\b(no offen[cs]e|with all due respect)\b,?/i, weight: MEDIUM, read: "May signal something harsh is coming", why: "These phrases usually brace the reader for criticism.", swap: () => "", action: "Remove it" },
  { re: /\bobviously\b/i, weight: MEDIUM, read: "May sound condescending", why: "It suggests the reader should already know.", swap: () => "", action: "Remove it" },
  { re: /\bnot working for me\b/i, weight: MEDIUM, read: "May feel dismissive", why: "It closes the topic without saying what would work.", swap: () => "not quite there for me yet. Could we talk through the goal?" },
  { re: /\bway more than (everyone|anyone) else\b/i, weight: MEDIUM, read: "May read as a complaint about others", why: "Comparing yourself to the team can make the reader defend them.", swap: () => "at capacity right now" },
  { re: /\b(?!ASAP\b|FYI\b|ETA\b)[A-Z]{4,}\b/, weight: MEDIUM, read: "May feel like shouting", why: "Words in capitals read as a raised voice.", swap: (m) => m.toLowerCase(), action: "Use lowercase" },

  // Light: small things that add up.
  { re: /,?\s*ok\?/i, weight: LIGHT, read: "May sound curt", why: "A trailing \u201cok?\u201d can read as a demand for agreement.", swap: () => ".", action: "Remove it" },
  { re: /\bhonestly,?\s/i, weight: LIGHT, read: "May signal criticism is coming", why: "\u201cHonestly\u201d often braces the reader for something negative.", swap: () => "", action: "Remove it" },
  { re: /\bkindly\b/i, weight: LIGHT, read: "Can sound stiff", why: "In many workplaces \u201ckindly\u201d reads as curt rather than polite.", swap: (m) => keepCase(m, "please") },
  { re: /!{2,}/, weight: LIGHT, read: "May feel like shouting", why: "Stacked exclamation marks raise the volume.", swap: () => "!", action: "Use one \u201c!\u201d" },
];

const WARM = /\b(thanks|thank you|please|appreciate|happy to|no rush|hope you|when you get a chance|if you can|sorry)\b/i;
const GREETING = /^\s*(hi|hey|hello|good (morning|afternoon)|dear)\b/i;

export function quickRead(message: string, reader: string): ToneRead {
  const flags: Flag[] = [];
  let weight = 0;

  // Every matching rule shapes the rewrite; the first four are shown as notes.
  const matches: Flag[] = [];
  for (const r of RULES) {
    const m = message.match(r.re);
    if (!m) continue;
    const quote = m[0].trim();
    if (!quote || matches.some((f) => f.quote.includes(quote) || quote.includes(f.quote))) continue;
    matches.push({ quote, read: r.read, why: r.why, swap: r.swap(quote), ...(r.action ? { action: r.action } : {}) });
    if (matches.length <= 4) weight += r.weight;
  }
  flags.push(...matches.slice(0, 4));

  const warm = WARM.test(message);
  const greeted = GREETING.test(message);
  const words = message.trim().split(/\s+/).filter(Boolean).length;
  // A short message with no greeting or thanks reads cooler, but isn't flagged on its own.
  const terse = !warm && !greeted && words < 25 ? 10 : 0;

  const pressure = Math.max(5, Math.min(95, 15 + weight + terse - (warm ? 10 : 0)));
  const warmth = Math.max(5, Math.min(90, 55 - weight * 0.6 + (warm ? 25 : 0) + (greeted ? 10 : 0) - terse));
  const formality = /client|leader|manager/.test(reader) ? 55 : 35;

  let rewrite = message;
  for (const f of matches) rewrite = rewrite.replace(f.quote, f.swap);
  rewrite = rewrite
    .replace(/\s+([.,!?])/g, "$1")
    .replace(/([.!?])\s*\./g, "$1")
    .replace(/,\s*\./g, ".")
    .replace(/ {2,}/g, " ")
    .trim()
    // Lowercase a swapped-in phrase that now follows a comma.
    .replace(/(,\s+)(Could|Would|Any|Let's|It sometimes|This isn't|As I)\b/g, (_, p, w) => p + w.toLowerCase())
    // Capitalize sentence starts.
    .replace(/(^|[.!?]\s+)([a-z])/g, (_, p, c) => p + c.toUpperCase())
    // Requests we turned into questions should end like questions.
    .replace(/\b((?:could|would|can) you[^.!?]*)\./gi, "$1?");

  const n = flags.length;
  const overall =
    n === 0
      ? pressure >= 30
        ? `Nothing stands out, though it's brief. ${cap(reader)} may read it as a little cool.`
        : "Nothing here looks likely to sting. It should land the way you mean it."
      : weight >= HEAVY
        ? `This might land harder than you mean with ${reader}.`
        : `A phrase or two might feel sharper to ${reader} than you intend.`;

  const works: string[] = [];
  if (warm) works.push("The thanks or please softens it");
  if (greeted) works.push("Opening with a greeting sets a friendly tone");
  if (!works.length) works.push("It's clear what you're asking for");

  return {
    overall,
    confidence: "low",
    dims: { warmth: Math.round(warmth), clarity: 65, pressure: Math.round(pressure), formality },
    works: works.slice(0, 2),
    flags,
    rewrite,
  };
}
