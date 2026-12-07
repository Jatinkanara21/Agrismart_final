/**
 * The API validates date fields into JS `Date` objects (UTC midnight for
 * `YYYY-MM-DD` input), but our Postgres `date` columns use string mode.
 * These helpers convert between the two without any timezone shift.
 */
export function toDateString(value: Date): string {
  return value.toISOString().slice(0, 10);
}

export function toOptionalDateString(value: Date | null | undefined): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  return toDateString(value);
}
