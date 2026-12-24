import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { GOALS, LIMITS, READERS } from "@/lib/options";
import { SYSTEM_PROMPT, parseRead, userPrompt } from "@/lib/prompt";
import { allow } from "@/lib/rateLimit";

export const runtime = "nodejs";

const client = process.env.ANTHROPIC_API_KEY ? new Anthropic() : null;
const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";

export async function POST(req: Request) {
  if (!client) {
    return NextResponse.json({ error: "Live reads aren't set up on this server yet." }, { status: 503 });
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!allow(ip)) {
    return NextResponse.json({ error: "You've done a lot of reads this hour. Take a breather and try again later." }, { status: 429 });
  }

  let body: { message?: unknown; reader?: unknown; goal?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }

  const message = typeof body.message === "string" ? body.message.trim() : "";
  const reader = READERS.includes(body.reader as (typeof READERS)[number]) ? (body.reader as string) : READERS[0];
  const goal = GOALS.includes(body.goal as (typeof GOALS)[number]) ? (body.goal as string) : GOALS[0];

  if (!message) return NextResponse.json({ error: "Write a message first." }, { status: 400 });
  if (message.length > LIMITS.maxMessageChars) {
    return NextResponse.json({ error: `Keep it under ${LIMITS.maxMessageChars} characters.` }, { status: 400 });
  }

  try {
    const res = await client.messages.create({
      model: MODEL,
      max_tokens: 1200,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: userPrompt({ message, reader, goal }) }],
    });
    const text = res.content.map((b) => (b.type === "text" ? b.text : "")).join("");
    return NextResponse.json(parseRead(text, message));
  } catch (err) {
    console.error("read failed", err);
    return NextResponse.json({ error: "That read didn't come through. Try again." }, { status: 502 });
  }
}
