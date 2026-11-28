/**
 * Auto-generated user id — jaise `1D54TD`.
 * 6 characters: pehla digit, baaki uppercase letters/digits.
 * Confusing characters (O, 0, I, 1) hata diye hain taaki padhne me galti na ho.
 */

const HEAD = '123456789';
const BODY = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const pick = (chars) => {
  const arr = new Uint8Array(1);
  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(arr);
  } else {
    arr[0] = Math.floor(Math.random() * 256);
  }
  return chars[arr[0] % chars.length];
};

/** Naya UID banao — jaise `1D54TD`. */
export const makeUid = (length = 6) => {
  let out = pick(HEAD);
  for (let i = 1; i < length; i += 1) out += pick(BODY);
  return out;
};

/** UID valid lagta hai? (chhota-sa sanity check) */
export const isUid = (value) => /^[A-Z0-9]{5,8}$/.test(String(value || '').toUpperCase());
