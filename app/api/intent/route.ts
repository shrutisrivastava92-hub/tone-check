import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { INTENT_SYSTEM, intentUserPrompt, parseIntentCheck } from "@/lib/intent/prompt";
import { allow } from "@/lib/rateLimit";

export const runtime = "nodejs";

const client = process.env.ANTHROPIC_API_KEY ? new Anthropic() : null;
const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";
const MAX = 4000;

export async function POST(req: Request) {
  // No key means the page uses its free offline check instead.
  if (!client) return NextResponse.json({ error: "offline" }, { status: 503 });

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!allow(ip)) return NextResponse.json({ error: "rate_limited" }, { status: 429 });

  let body: { intent?: unknown; draft?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const intent = typeof body.intent === "string" ? body.intent.trim().slice(0, 1000) : "";
  const draft = typeof body.draft === "string" ? body.draft.trim() : "";
  if (!draft || draft.length > MAX) return NextResponse.json({ error: "bad_request" }, { status: 400 });

  try {
    const res = await client.messages.create({
      model: MODEL,
      max_tokens: 1800,
      system: INTENT_SYSTEM,
      messages: [{ role: "user", content: intentUserPrompt(intent, draft) }],
    });
    const text = res.content.map((b) => (b.type === "text" ? b.text : "")).join("");
    return NextResponse.json(parseIntentCheck(text, draft));
  } catch (err) {
    console.error("intent check failed", err);
    return NextResponse.json({ error: "failed" }, { status: 502 });
  }
}
