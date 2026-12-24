import type { Metadata } from "next";
import ToneChecker from "@/components/ToneChecker";
import { PRINCIPLES } from "@/lib/options";

export const metadata: Metadata = {
  title: "Lab: How will this land?",
  description: "The tone engine on its own: paste a message and see the full read, highlighted phrases and gentle swaps.",
};

export default function Lab() {
  return (
    <>
      <header className="wrap hero">
        <h1>The lab</h1>
        <p>
          The engine behind the nudge, on its own. Paste a message to see the full read: tone bars, highlighted phrases and
          gentle swaps you can take or leave.
        </p>
      </header>

      <ToneChecker />

      <section className="notes">
        <div className="wrap">
          <h2>The feedback is the design</h2>
          <p className="intro">
            The model doesn&apos;t matter much here. What matters is how feedback on something personal, like your own
            words, is delivered so it helps instead of stinging.
          </p>
          <div className="grid">
            {PRINCIPLES.map((p) => (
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
