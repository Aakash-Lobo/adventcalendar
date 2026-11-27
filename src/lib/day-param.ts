/** Parse a /days/:day route parameter: an integer 1–24, else null. */
export function parseDayParam(raw: string): number | null {
  if (!/^\d{1,2}$/.test(raw)) return null;
  const day = Number(raw);
  return day >= 1 && day <= 24 ? day : null;
}
