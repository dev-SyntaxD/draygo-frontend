/** ISO 6346 check (same rules as the API) for instant feedback while typing. */
const LETTER_VALUES: Record<string, number> = (() => {
  const out: Record<string, number> = {};
  let v = 10;
  for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
    if (v % 11 === 0) v += 1;
    out[ch] = v;
    v += 1;
  }
  return out;
})();

export const normalizeContainer = (raw: string) =>
  raw.toUpperCase().replace(/[\s\-./]/g, '');

export type ContainerCheck =
  | { state: 'empty' | 'typing' | 'format' }
  | { state: 'check_digit'; expected: number }
  | { state: 'valid'; number: string };

export function checkContainer(raw: string): ContainerCheck {
  const n = normalizeContainer(raw);
  if (!n) return { state: 'empty' };
  if (n.length < 11) return { state: 'typing' };
  if (!/^[A-Z]{3}[UJZ]\d{7}$/.test(n)) return { state: 'format' };
  let sum = 0;
  for (let i = 0; i < 10; i += 1)
    sum += (/\d/.test(n[i]) ? Number(n[i]) : LETTER_VALUES[n[i]]) * 2 ** i;
  const expected = (sum % 11) % 10;
  return expected === Number(n[10])
    ? { state: 'valid', number: n }
    : { state: 'check_digit', expected };
}
