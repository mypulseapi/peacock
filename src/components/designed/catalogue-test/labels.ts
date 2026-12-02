/** `{name}` in a label, filled from `vars`; a name with no value stays as written. */
export function fill(s: string, vars: Record<string, string | number>) {
  return s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}

/** A label lookup, as the page builds it from its messages. */
export type T = (k: string, vars?: Record<string, string | number>) => string;

/** The labels the record and its Copy buttons read, which the developer's page takes from the card's. */
export const RECORD_LABELS = [
  "verifyCopy",
  "verifyCopied",
  "verifyCopyField",
  "verifyDnsType",
  "verifyDnsHost",
  "verifyDnsValue",
] as const;
