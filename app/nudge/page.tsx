import type { Metadata } from "next";
import ComposeNudge from "@/components/ComposeNudge";
import { NUDGE_PRINCIPLES } from "@/lib/options";

export const metadata: Metadata = {
  title: "Send nudge: Tone check",
  description: "A send-time tone nudge that speaks up only when a message might land harder than you mean.",
};

export default function Nudge() {
  return (
    <>
      <header className="wrap hero">
        <h1>Tone check, at the moment you hit Send</h1>
        <p>
          Nobody opens a separate tool to check a message. So this lives where you write, stays out of the way, and speaks up
          only when a message might land harder than you mean. Press Send to try it.
        </p>
      </header>

      <ComposeNudge />

      <section className="notes">
        <div className="wrap">
          <h2>Designing the interruption</h2>
          <p className="intro">
            Interrupting someone on Send is expensive. Every nudge spends trust, so the design is mostly about when to stay
            quiet.
          </p>
          <div className="grid">
            {NUDGE_PRINCIPLES.map((p) => (
              <div key={p.title}>
                <h3>{p.title}</h3>
                <p>{p.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
