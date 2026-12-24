import IntentChecker from "@/components/IntentChecker";
import { INTENT_PRINCIPLES } from "@/lib/intent/examples";

export default function Home() {
  return (
    <>
      <header className="wrap hero">
        <h1>Did the AI say what you meant?</h1>
        <p>
          AI writes the email, and you hit Send. Before you do, check whether it promised something you didn&apos;t, softened a
          no into a maybe, dropped your point, or tripled the length.
        </p>
      </header>

      <IntentChecker />

      <section className="notes">
        <div className="wrap">
          <h2>Your intent is the source of truth</h2>
          <p className="intro">
            AI writing tools optimize for polish. Polish isn&apos;t the risk. The risk is a message that reads beautifully and
            commits you to something you never meant.
          </p>
          <div className="grid">
            {INTENT_PRINCIPLES.map((p) => (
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
