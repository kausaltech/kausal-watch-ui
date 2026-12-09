/** Changes below 0.01 % are not shown */
const INSIGNIFICANT_CHANGE = 1e-4;

/**
 * The change from one value to another as a fraction of the starting value,
 * or null when there is nothing to compare or the values are in effect equal.
 */
export function getRelativeChange(from: number | null, to: number | null): number | null {
  if (from == null || to == null || from === 0) return null;
  const change = (to - from) / Math.abs(from);
  return Math.abs(change) < INSIGNIFICANT_CHANGE ? null : change;
}
