import type { ToneRead } from "./types";

/** Shown on first load so the tool opens mid-use rather than empty. */
export const DEMO_READ: ToneRead = {
  overall: "Your reader will likely feel blamed and rushed. The urgency comes through, but the warmth doesn't.",
  confidence: "high",
  dims: { warmth: 18, clarity: 72, pressure: 88, formality: 30 },
  works: ["It's clear what you need", "It's short and direct"],
  flags: [
    { quote: "still isn't done", read: "May read as blame", why: "\u201cStill\u201d suggests they've let you down repeatedly.", swap: "isn't in yet" },
    { quote: "I needed it yesterday", read: "May feel like a guilt trip", why: "It points at a deadline that's passed without saying what happens now.", swap: "I'd hoped to have it yesterday, so I'm a bit tight on time" },
    { quote: "Just get it to me ASAP, ok?", read: "May read as a curt order", why: "\u201cJust\u201d and \u201cok?\u201d together can sound impatient, and ASAP gives no real time.", swap: "Could you send it over by 3 today? Happy to help if something's blocking you." },
  ],
  rewrite:
    "Hey, checking in on the deck. I'd hoped to have it yesterday, so I'm a bit tight on time now. Could you send it over by 3 today? Happy to help if something's blocking you.",
};
