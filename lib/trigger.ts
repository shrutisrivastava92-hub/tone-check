import type { ToneRead } from "./types";

export type Sensitivity = "sting" | "often" | "never";

export const SENSITIVITY: { id: Sensitivity; label: string; hint: string }[] = [
  { id: "sting", label: "Only when it might sting", hint: "Two or more phrases, or high pressure" },
  { id: "often", label: "More often", hint: "Any phrase, or medium pressure" },
  { id: "never", label: "Never", hint: "Send without checking" },
];

export type Decision = { nudge: boolean; reasons: string[]; rule: string };

/**
 * The interrupt decision. Kept deliberately simple and visible: the prototype
 * shows this rule in the "Behind the nudge" panel so the threshold is a design
 * choice people can see and argue with, not a hidden score.
 */
export function decide(read: ToneRead, sensitivity: Sensitivity): Decision {
  const n = read.flags.length;
  const p = read.dims.pressure;
  if (sensitivity === "never") return { nudge: false, reasons: [], rule: "Checks are off" };

  const [minFlags, minPressure] = sensitivity === "sting" ? [2, 70] : [1, 50];
  const reasons: string[] = [];
  if (n >= minFlags) reasons.push(`${n} phrase${n === 1 ? "" : "s"} worth a second look`);
  if (p >= minPressure) reasons.push(`pressure is ${p >= 67 ? "high" : "medium"} (${p})`);
  return {
    nudge: reasons.length > 0,
    reasons,
    rule: `Nudge if ${minFlags}+ phrase${minFlags === 1 ? "" : "s"} or pressure \u2265 ${minPressure}`,
  };
}
