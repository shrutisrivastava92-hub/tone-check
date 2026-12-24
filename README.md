# How will this land?

An AI UX experiment in feedback design. Paste a message before you send it, choose who's reading it and how you want to sound, and see how it might land, with gentle suggestions you can take or leave.

Designed by Shruti Srivastava and built with Claude Code.

## The question

Tone checkers exist, but most are built around the model: they score your writing and tell you what's wrong with it. Feedback on your own words is personal, and badly delivered feedback gets ignored or makes people defensive.

So the experiment flips the focus. **The model is a commodity. The feedback is the design.** How do you tell someone their message might sting, in a way that actually helps?

## Design principles

1. **Describe the reader, not the writer.** Notes say how a phrase *may read* ("may read as blame"), never what kind of person wrote it.
2. **Start with what works.** Strengths come before problems, so edits feel like tuning rather than correction.
3. **Point to the exact words.** Every note is tied to a highlighted phrase. If the model points at words that aren't in the message, the note is dropped (`lib/prompt.ts`).
4. **Suggest, never overwrite.** Swaps are offers: *Use this*, *Keep mine*, and Undo are always available.
5. **Be honest about certainty.** Each read carries a confidence label, and the page reminds you that tone is a guess.
6. **Show the read going stale.** Edit the message and the panel says the read is out of date instead of quietly showing old advice.

## How it works

- `components/ToneChecker.tsx`: the whole interface, a single client component. It opens with a sample read so it's never empty.
- `app/api/read/route.ts`: a server route that calls the Claude API. The API key never reaches the browser. Inputs are validated, and messages are capped at 2,000 characters.
- `lib/prompt.ts`: the system prompt, which encodes the principles above, plus a parser that sanitizes the model's JSON before the UI uses it.
- `lib/rateLimit.ts`: a simple per-IP limit (20 reads an hour) as a speed bump against abuse.

Messages aren't stored or logged.

## Run it locally

```bash
npm install
cp .env.example .env.local   # then paste your Anthropic API key
npm run dev
```

Open http://localhost:3000. Without a key, the sample read still works and live reads show a friendly "not set up" note.

## Deploy

Import the repo into [Vercel](https://vercel.com/new), add `ANTHROPIC_API_KEY` under Environment Variables, and deploy. Set a monthly spend limit on the key in the Anthropic Console. Each read costs a fraction of a cent.

## What I'd test next

- Do people take swaps more often when they see *why* first, or the suggestion first?
- Does the confidence label change how much people trust a read?
- Where do people choose *Keep mine*, and what does that say about where the model misreads tone?
