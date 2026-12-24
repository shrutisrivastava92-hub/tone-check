import type { IntentCheck, IntentFlag, IntentPoint } from "./types";

/**
 * A free, rule-based intent check for when no model is available. It can't
 * understand meaning, so it looks for the patterns that most often go wrong
 * when AI writes for you: promises, apologies and specifics you never gave,
 * a "no" that lost its no, points that vanished, and padding.
 */

const STOP = new Set(
  "a an and are as at be but by for from has have i i'm im in is it its it's me my of on or so that the their them they this to was we were will with you your can can't cannot don't won't not no tell say let ask offer them him her about just also into than then there what when which who how all any our".split(" "),
);

// A few common paraphrases, so "at capacity" matches "my plate is full".
const SYNONYMS: Record<string, string[]> = {
  capacity: ["full", "plate", "bandwidth", "busy", "stretched", "swamped"],
  thank: ["thanks", "grateful", "gratitude", "appreciat"],
  referral: ["refer", "recommend", "introduc"],
  interview: ["interview"],
  sorry: ["apolog", "regret"],
  earliest: ["earliest", "soonest"],
};

const NEGATION_INTENT = /\b(no|can't|cannot|can not|won't|not able|unable|decline|isn't possible|not possible|can't move)\b/i;
const NEGATION_DRAFT = /\b(can't|cannot|can not|won't|unable|not able|isn't possible|not possible|decline|have to say no|no,|not going to|isn't feasible|not feasible)\b/i;
const APOLOGY = /\b(apologi[sz]e|apologies|sorry|regret)\b/i;
const COMMIT = /\b(I'll|I will|we'll|we will|I can(?!'t)|we can(?!'t)|I'd be happy to|happy to|I'd love to|we'd love to|do our (very )?best|explore (options|ways)|find a (path|way)|I'm confident I can|count on me|I'll be sure to|keep you posted|committed to)\b/i;
const SPECIFIC = /\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|tonight|this week|next week|end of (day|week)|eod|eow|\d+(:\d\d)?\s?(am|pm)|\d+|january|february|march|april|may|june|july|august|september|october|november|december|coffee|lunch|call)\b/gi;
const GENERIC =
  /\b(I hope (this|my) (message|email|note) finds you well|I wanted to take a moment to|please don'?t hesitate to reach out[^.!?]*|I wanted to (be transparent|circle back|reach out|touch base)|at your earliest convenience|it truly means the world( to me)?|I can'?t thank you enough|looking forward to connecting( soon)?|thank you so much for thinking of me|I truly appreciate|we completely understand|we're excited about your enthusiasm)\b[!.,]?/gi;

const words = (s: string) => s.toLowerCase().match(/[a-z']+|\d+/g) ?? [];
const stem = (w: string) => w.replace(/'s$/, "").slice(0, 6);
const keyWords = (s: string) => words(s).filter((w) => w.length > 2 && !STOP.has(w));

function inText(word: string, text: string): boolean {
  const t = text.toLowerCase();
  if (t.includes(stem(word))) return true;
  return (SYNONYMS[word] ?? Object.entries(SYNONYMS).find(([k]) => stem(k) === stem(word))?.[1] ?? []).some((s) => t.includes(s));
}

/** Split the draft into sentences, keeping exact substrings so flags can point at them. */
function sentences(text: string): string[] {
  return (text.match(/[^.!?\n]+[.!?]*/g) ?? []).map((s) => s.trim()).filter((s) => s.length > 3);
}

/** Split the intent into points: sentences, then "and"-joined clauses. Strip instruction verbs. */
function intentPoints(intent: string): string[] {
  return intent
    .split(/[.;\n]+|,\s*(?:and|but)\s+|\s+and\s+(?=(?:offer|tell|say|ask|mention|let)\b)/i)
    .map((s) => s.trim())
    .filter((s) => keyWords(s).length > 0);
}

const cleanup = (t: string) =>
  t
    .replace(/[ \t]{2,}/g, " ")
    .replace(/ +([.,!?])/g, "$1")
    .replace(/,\s*\./g, ".")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/(^|[.!?]\s+)([a-z])/g, (_, p, c) => p + c.toUpperCase())
    .trim();

export function offlineIntentCheck(intent: string, draft: string): IntentCheck {
  const flags: IntentFlag[] = [];
  const taken = (q: string) => flags.some((f) => f.quote.includes(q) || q.includes(f.quote));
  const add = (f: IntentFlag) => {
    if (flags.length < 5 && f.quote && draft.includes(f.quote) && !taken(f.quote)) flags.push(f);
  };

  const hasIntent = keyWords(intent).length > 0;
  const saidNo = hasIntent && NEGATION_INTENT.test(intent);
  const noSoftened = saidNo && !NEGATION_DRAFT.test(draft);

  if (hasIntent) {
    for (const s of sentences(draft)) {
      const keys = keyWords(s);
      const overlap = keys.length ? keys.filter((w) => inText(w, intent)).length / keys.length : 1;
      const newSpecifics = [...s.matchAll(SPECIFIC)].map((m) => m[0]).filter((x) => !intent.toLowerCase().includes(x.toLowerCase()));

      if (COMMIT.test(s) && noSoftened) {
        add({ kind: "changed", quote: s, why: "You meant no, but this reads as a yes or a maybe.", fix: "" });
      } else if (COMMIT.test(s) && overlap < 0.5) {
        add({ kind: "added", quote: s, why: `A commitment you didn't mention${newSpecifics.length ? `, including \u201c${newSpecifics[0]}\u201d` : ""}. The reader will hold you to it.`, fix: "" });
      } else if (APOLOGY.test(s) && !APOLOGY.test(intent)) {
        add({ kind: "added", quote: s, why: "An apology you didn't intend. It can suggest you did something wrong.", fix: "" });
      } else if (newSpecifics.length && overlap < 0.4 && !/^(hi|hey|hello|dear|best|thanks|cheers)\b/i.test(s)) {
        add({ kind: "added", quote: s, why: `It adds a detail you didn't give (\u201c${newSpecifics[0]}\u201d). Check it's true before sending.`, fix: "" });
      }
    }
  }

  // Stock phrases: flag the whole sentence, so removing it never leaves a fragment.
  let generic = 0;
  const sents = sentences(draft);
  for (const m of draft.matchAll(GENERIC)) {
    if (generic >= 2) break;
    const sentence = sents.find((x) => x.includes(m[0].replace(/[!.,]$/, "")));
    if (!sentence) continue;
    const before = flags.length;
    add({ kind: "generic", quote: sentence, why: `“${m[0].replace(/[!.,]$/, "")}” is stock phrasing that makes the message sound machine-written.`, fix: "" });
    if (flags.length > before) generic++;
  }

  const points: IntentPoint[] = intentPoints(intent).map((p) => {
    const keys = keyWords(p);
    const share = keys.filter((w) => inText(w, draft)).length / keys.length;
    if (NEGATION_INTENT.test(p) && noSoftened) return { point: p, status: "changed", note: "The draft doesn't clearly say no." };
    if (share >= 0.6) return { point: p, status: "kept", note: "The draft seems to cover this." };
    if (share <= 0.34) return { point: p, status: "dropped", note: "This doesn't seem to appear in the draft." };
    return { point: p, status: "changed", note: "Partly there. Check it still means what you meant." };
  });

  const wi = words(intent).length;
  const wd = words(draft).length;
  const ratio = wi ? wd / wi : 0;

  const added = flags.filter((f) => f.kind === "added").length;
  const dropped = points.filter((p) => p.status === "dropped").length;
  const parts: string[] = [];
  if (noSoftened) parts.push("Your no may have turned into a maybe.");
  if (added) parts.push(`It adds ${added === 1 ? "something" : `${added} things`} you didn't say.`);
  if (dropped) parts.push(`${dropped === 1 ? "One of your points seems" : `${dropped} of your points seem`} to be missing.`);
  if (ratio >= 2.5) parts.push(`It's ${ratio.toFixed(1)}\u00d7 longer than what you meant.`);
  const verdict = !hasIntent
    ? "Add a line about what you meant to check the draft against it. For now, only stock phrases were checked."
    : parts.length
      ? parts.join(" ")
      : "Looks close to what you meant. Nothing added or dropped that this check can see.";

  let fixed = draft;
  for (const f of flags) fixed = fixed.replace(f.quote, f.fix);
  // Offline, the fix only removes what was flagged. It doesn't try to write new text.
  fixed = cleanup(fixed);

  return { verdict, points, flags, fixed };
}
