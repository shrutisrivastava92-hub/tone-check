# Did the AI say what you meant?

An AI UX experiment by Shruti Srivastava. Designed and built with Claude Code.

**Live:** https://tone-check-liart.vercel.app

## Why this exists

The project started as a tone checker, then became a send-time tone nudge (both are in the Git history). Then a harder question came up: **people increasingly don't write their emails at all. AI does.** Grammarly and AI writers already make text polished, so tone isn't the gap anymore.

The real problem with AI-written messages is that they say things you didn't mean:
- **Additions.** A deadline you never offered, an apology you didn't owe, a coffee you never suggested. This is the costliest error, because the reader acts on it.
- **Changes.** A clear no softened into "we'll explore options".
- **Drops.** The one point you cared about quietly disappears.
- **Inflation.** Twenty words of intent become a hundred and twenty, and the reader pays for it.

Nobody checks for this. So the intent check makes **your intent the source of truth**: you write a line about what you meant, and the draft is measured against it.

### Design principles

1. **Your intent leads.** Every check is measured against what you meant, not against an idea of a good email.
2. **Additions are the risk.** Promises, deadlines and apologies you didn't make are flagged first, in pink.
3. **Length is a cost.** The ratio of draft to intent is shown plainly.
4. **Credit what it kept.** Points carried through are marked kept, so you trust the check when it does flag something.
5. **Fix in one click, or keep it.** Every flag offers a fix and a way to keep the draft's wording, with undo.
6. **Say when it's fine.** If the draft says what you meant, the page says so and gets out of the way.

### Free by default

The live site runs with no API key, so it costs nothing to host or use. A rule-based check (`lib/intent/offline.ts`) catches the common failures: commitments and apologies not in your intent, new dates or numbers, a "no" with no no left in it, missing points and padding. It says plainly that it can't read meaning. Add an `ANTHROPIC_API_KEY` and the same page switches to live Claude checks (`app/api/intent/route.ts`).

## How it works

- `components/IntentChecker.tsx`: the whole interface, a single client component. It opens with a sample check so it's never empty.
- `lib/intent/offline.ts`: the free rule-based check.
- `lib/intent/prompt.ts`: the prompt and parser for live checks. Flags must quote real text from the draft, or they're dropped.
- `app/api/intent/route.ts`: the server route for live checks. The API key never reaches the browser.
- `lib/rateLimit.ts`: a simple per-IP limit as a speed bump against abuse.

Messages aren't stored or logged.

## Run it locally

```bash
npm install
cp .env.example .env.local   # then paste your Anthropic API key
npm run dev
```

Open http://localhost:3000. Without a key, the page uses the free offline check.

## Deploy

Import the repo into [Vercel](https://vercel.com/new), add `ANTHROPIC_API_KEY` under Environment Variables, and deploy. The key is optional: without it the site runs the free offline check. If you add one, set a monthly spend limit in the Anthropic Console.

## What I'd test next

- Bring five people an AI-drafted email they actually sent. What does the check find that they missed?
- Which flag type do people act on most: additions, changes or drops?
- Does writing a one-line intent first change how people prompt the AI in the first place?
