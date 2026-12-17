/**
 * Deterministic 32-bit generator for arcade games.
 * Same function as the puzzle helper, copied so arcade code does not import the puzzle core.
 */
export function nextRng(state: number): { readonly state: number; readonly value: number } {
  let a = state >>> 0;
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return { state: a >>> 0, value: ((t ^ (t >>> 14)) >>> 0) / 4294967296 };
}
