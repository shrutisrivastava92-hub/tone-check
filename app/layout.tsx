import type { Metadata } from "next";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/space-grotesk/500.css";
import "@fontsource/space-grotesk/700.css";
import "./globals.css";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Tone check: How will this land?",
  description: "A send-time tone nudge that speaks up only when a message might land harder than you mean. An AI UX experiment by Shruti Srivastava.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <nav className="wrap nav">
          <Link href="/" className="brand">Tone check</Link>
          <span>
            <Link href="/">In context</Link>
            <Link href="/lab">Lab</Link>
            <a href="https://github.com/shrutisrivastava92-hub/tone-check">Code</a>
          </span>
        </nav>
        {children}
        <footer className="wrap">
          An AI UX experiment by Shruti Srivastava, designed and built with Claude Code. Tone reads are guesses, and you know
          the relationship better than any model does. Messages aren&apos;t stored.
        </footer>
      </body>
    </html>
  );
}
