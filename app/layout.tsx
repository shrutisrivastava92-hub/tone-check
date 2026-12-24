import type { Metadata } from "next";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/space-grotesk/500.css";
import "@fontsource/space-grotesk/700.css";
import "./globals.css";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Did the AI say what you meant?",
  description: "Check an AI-written draft against what you meant: added promises, softened noes, dropped points and padding. AI UX experiments by Shruti Srivastava.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <nav className="wrap nav">
          <Link href="/" className="brand">AI writing experiments</Link>
          <span>
            <Link href="/">Intent check</Link>
            <Link href="/nudge">Send nudge</Link>
            <Link href="/lab">Tone lab</Link>
            <a href="https://github.com/shrutisrivastava92-hub/tone-check">Code</a>
          </span>
        </nav>
        {children}
        <footer className="wrap">
          An AI UX experiment by Shruti Srivastava, designed and built with Claude Code. Checks are a second opinion: you know
          what you meant better than any model does. Messages aren&apos;t stored.
        </footer>
      </body>
    </html>
  );
}
