// Unambiguous alphabet: no O/0, I/l/1 — these keys get typed by hand sometimes.
const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

export function makeKey(length = 22) {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = '';
  for (const b of bytes) out += ALPHABET[b % ALPHABET.length];
  return out;
}

export function makeId() {
  return makeKey(12);
}
