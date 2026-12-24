import type { ToneRead } from "./types";

export type Span = { start: number; end: number; index: number; swapped: boolean };

/** Non-overlapping ranges in the message for each flag (or its swap, once applied). */
export function findSpans(text: string, read: ToneRead, swapped: Set<number>): Span[] {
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
