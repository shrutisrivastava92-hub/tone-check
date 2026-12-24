import type { IntentCheck } from "./types";

export const INTENT_EXAMPLES: { label: string; intent: string; draft: string }[] = [
  {
    label: "Saying no",
    intent: "Tell Priya no, I can't take on the onboarding redesign this sprint. I'm at capacity. Offer to start it next sprint.",
    draft:
      "Hi Priya,\n\nI hope this message finds you well! Thank you so much for thinking of me for the onboarding redesign. It's such an exciting project and I'd truly love to be part of it.\n\nI wanted to be transparent that my plate is quite full at the moment. That said, I'm confident I can find some time to start exploring ideas this week, and I'll aim to have initial concepts ready by Friday.\n\nI apologize for any inconvenience this may cause. Please don't hesitate to reach out if you have any questions!\n\nBest regards",
  },
  {
    label: "Thank-you note",
    intent: "Thank Dana for the referral. Tell her I got the interview at Northwind on Tuesday.",
    draft:
      "Dear Dana,\n\nI just wanted to take a moment to express my heartfelt gratitude for your incredibly generous referral. It truly means the world to me, and I can't thank you enough for your unwavering support throughout my career journey.\n\nI'm thrilled to share that I've been invited to interview at Northwind! I'll be sure to keep you posted every step of the way, and I'd love to take you out for coffee to thank you properly.\n\nWith deepest appreciation",
  },
  {
    label: "Pushing back",
    intent: "Tell the client the launch date can't move up to March 1. Earliest is March 15 because QA needs two weeks.",
    draft:
      "Hi Alex,\n\nThanks for reaching out about the launch timeline. We completely understand the importance of an earlier date and we're excited about your enthusiasm!\n\nWe'll do our very best to explore options for accelerating the schedule toward March 1. Our team is committed to finding a path forward, and we're happy to discuss potential tradeoffs.\n\nLooking forward to connecting soon!",
  },
];

/** A hand-written check for the first example, shown on load so the page opens mid-use. */
export const INTENT_DEMO: IntentCheck = {
  verdict: "It turns your no into a yes. The draft promises concepts by Friday, which you never offered, and it drops next sprint.",
  points: [
    { point: "Say no to the onboarding redesign this sprint", status: "changed", note: "The draft never says no. It says you'll start exploring this week." },
    { point: "You're at capacity", status: "kept", note: "\u201cMy plate is quite full\u201d covers it, softly." },
    { point: "Offer to start next sprint", status: "dropped", note: "Next sprint isn't mentioned anywhere." },
  ],
  flags: [
    { kind: "added", quote: "and I'll aim to have initial concepts ready by Friday", why: "A new deadline you didn't offer. Priya will plan around it.", fix: "" },
    { kind: "changed", quote: "I'm confident I can find some time to start exploring ideas this week", why: "This reverses your no. It reads as yes, just slower.", fix: "I can't take it on this sprint, but I'd be glad to start it next sprint" },
    { kind: "added", quote: "I apologize for any inconvenience this may cause.", why: "An apology you didn't intend. Saying no to extra work isn't a fault.", fix: "" },
    { kind: "generic", quote: "I hope this message finds you well!", why: "A stock opener that makes the message sound machine-written.", fix: "" },
  ],
  fixed:
    "Hi Priya,\n\nThanks for thinking of me for the onboarding redesign. I can't take it on this sprint because I'm at capacity, but I'd be glad to start it next sprint if that works.\n\nBest",
};

export const INTENT_PRINCIPLES: { title: string; body: string }[] = [
  { title: "Your intent leads", body: "You write what you meant in a line. Every check is measured against that, not against some idea of a good email." },
  { title: "Additions are the risk", body: "A promise, a deadline or an apology you didn't make is the costliest error, so those are flagged first and in pink." },
  { title: "Length is a cost", body: "A 20-word intent that becomes 120 words spends the reader's time. The page shows the ratio plainly." },
  { title: "Credit what it kept", body: "Points the draft carried through are marked kept, so you trust the check when it does flag something." },
  { title: "Fix in one click, or keep it", body: "Every flag offers a fix and a way to keep the draft's wording. Undo is always there." },
  { title: "Say when it's fine", body: "If the draft says what you meant, the page says so and gets out of the way." },
];
