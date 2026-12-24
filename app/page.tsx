import ToneChecker from "@/components/ToneChecker";
import { PRINCIPLES } from "@/lib/options";

export default function Home() {
  return (
    <>
      <header className="wrap hero">
        <h1>How will this land?</h1>
        <p>
          Paste a message before you send it. You&apos;ll see how it might feel to the reader, which phrases carry the most
          weight, and gentle swaps you can take or leave.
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

      <footer className="wrap">
        An AI UX experiment by Shruti Srivastava, designed and built with Claude Code. Tone reads are guesses, and you know
        the relationship better than any model does. Messages aren&apos;t stored.
      </footer>
    </>
  );
}
