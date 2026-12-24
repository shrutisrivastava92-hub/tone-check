export const READERS = [
  "a teammate",
  "my manager",
  "a client",
  "a senior leader",
  "a friend",
  "a stranger",
] as const;

export const GOALS = [
  "firm but kind",
  "friendly",
  "professional",
  "apologetic",
  "confident",
] as const;

export const PRESETS: { label: string; text: string }[] = [
  { label: "Late deliverable", text: "Hey, I noticed the deck still isn't done. I needed it yesterday. Just get it to me ASAP, ok?" },
  { label: "Saying no", text: "I can't take this on. I'm already doing way more than everyone else on the team." },
  { label: "Feedback", text: "Honestly the design feels a bit off. Not sure what you were going for but it's not working for me." },
  { label: "Follow-up", text: "Just following up again since I haven't heard back. Per my last email, I need an answer." },
];

export const PRINCIPLES: { title: string; body: string }[] = [
  { title: "Describe the reader, not the writer", body: "Every note says how a phrase may read, never what kind of person wrote it. \u201cMay read as blame\u201d lands; \u201cYou sound rude\u201d doesn\u2019t." },
  { title: "Start with what works", body: "The read names strengths before problems, so the edits feel like tuning rather than correction." },
  { title: "Point to the exact words", body: "Highlights tie each note to a phrase in the message, so feedback is concrete and quick to act on." },
  { title: "Suggest, never overwrite", body: "Swaps are offers. You can take one, keep your own words, or undo, and the message stays yours." },
  { title: "Be honest about certainty", body: "A confidence label and the footer line remind you that tone is a guess, and context lives with you." },
  { title: "Show the read going stale", body: "Edit the message and the panel tells you it\u2019s out of date, instead of quietly showing old advice." },
];

export const LIMITS = { maxMessageChars: 2000 };
