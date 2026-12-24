export type PointStatus = "kept" | "changed" | "dropped";
export type FlagKind = "added" | "changed" | "generic";

export interface IntentPoint {
  point: string;
  status: PointStatus;
  note: string;
}

export interface IntentFlag {
  kind: FlagKind;
  /** Exact substring of the draft. */
  quote: string;
  why: string;
  /** Replacement text, or "" to remove the quote. */
  fix: string;
}

export interface IntentCheck {
  verdict: string;
  points: IntentPoint[];
  flags: IntentFlag[];
  fixed: string;
}
