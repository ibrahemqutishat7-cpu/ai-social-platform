/** Minimal text sanitiser — strips control chars and clamps length. */
export function sanitizeText(input: unknown, max = 2000): string {
  if (typeof input !== "string") return "";
  const cleaned = input
    .replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, "")
    .trim();
  return cleaned.slice(0, max);
}

export function isValidUsername(u: string) {
  return /^[a-z0-9_]{3,20}$/.test(u);
}
