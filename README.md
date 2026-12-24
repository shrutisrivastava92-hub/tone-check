# Did the AI say what you meant?

AI UX experiments in writing with AI, by Shruti Srivastava. Designed and built with Claude Code.

**Live:** https://tone-check-liart.vercel.app

| Page | What it is |
| --- | --- |
| `/` **Intent check** | Paste what you meant and the AI's draft. See what it added, changed, dropped or padded, with one-click fixes. |
| `/nudge` **Send nudge** | A tone check that speaks up at the moment you hit Send, only when a message might sting. |
| `/lab` **Tone lab** | The tone engine on its own. |

## Where this ended up, and why

The project started as a tone checker, then moved to the moment of sending. Then a harder question came up: **people increasingly don't write their emails at all. AI does.** Grammarly and AI writers already make text polished, so tone isn't the gap anymore.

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

## The send nudge (earlier experiment)

### Designing the interruption

Interrupting someone on Send is expensive. Every nudge spends trust, so most of the design is about when to stay quiet.

- **Interrupt rarely.** By default it nudges only when two or more phrases stand out or pressure is high (`lib/trigger.ts`). Most messages send untouched.
- **Send anyway is one click.** The nudge never blocks, and there's no "are you sure?".
- **Lead with the reader.** "This might land harder than you mean with your manager", not "You sound rude."
- **Back off when ignored.** After two "send anyway"s to the same person, it offers to stop checking them.
- **Never get stuck.** If the model is slow or unreachable, a rule-based quick check (`lib/heuristic.ts`) takes over within 8 seconds and labels itself as a rougher guess.
- **Make the threshold visible.** The prototype's "Behind the nudge" panel shows the sensitivity setting and the rule behind each decision, so the trigger is a design choice, not a hidden score.

## The question behind the lab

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

- `components/IntentChecker.tsx`: the intent check interface.
- `lib/intent/`: types, the prompt and parser for live checks, the offline check, and examples.
- `components/ComposeNudge.tsx`: the send-time prototype, with compose window, nudge, review and back-off.
- `components/ToneChecker.tsx`: the lab interface. It opens with a sample read so it's never empty.
- `lib/trigger.ts`: the interrupt decision, kept small and readable on purpose.
- `lib/heuristic.ts`: the offline fallback check.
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

Open http://localhost:3000. Without a key, the nudge uses the offline quick check and the lab shows its sample read.

## Deploy

Import the repo into [Vercel](https://vercel.com/new), add `ANTHROPIC_API_KEY` under Environment Variables, and deploy. Set a monthly spend limit on the key in the Anthropic Console. Each read costs a fraction of a cent.

## What I'd test next

- Where's the right default threshold? Too low and people learn to click past it; too high and it misses the messages that matter.
- Does naming the reader ("with your manager") make people more likely to review than a generic warning?
- Do people take swaps more often when they see *why* first, or the suggestion first?
- Does the confidence label change how much people trust a read?
- Where do people choose *Keep mine*, and what does that say about where the model misreads tone?
