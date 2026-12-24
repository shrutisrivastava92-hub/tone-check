export type Confidence = "low" | "medium" | "high";

export interface Flag {
  /** Exact substring of the message this note is about. */
  quote: string;
  /** How the phrase may come across to the reader, in a few words. */
  read: string;
  /** One sentence on why. */
  why: string;
  /** A gentler replacement, in the writer's voice. */
  swap: string;
  /** Optional short button label, used when the swap alone would read oddly. */
  action?: string;
}

export interface ToneRead {
  overall: string;
  confidence: Confidence;
  dims: { warmth: number; clarity: number; pressure: number; formality: number };
  works: string[];
  flags: Flag[];
  rewrite: string;
}

export interface ReadRequest {
  message: string;
  reader: string;
  goal: string;
}
