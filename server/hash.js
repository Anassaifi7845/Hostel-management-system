import crypto from 'node:crypto';

const SALT = 'lpu-hostel-care::demo';

/** Demo-only password hashing. Real deployments must use a dedicated auth provider. */
export function hashPassword(password, salt = SALT) {
  return crypto.scryptSync(password, salt, 32).toString('hex');
}

export function verifyPassword(password, hash, salt = SALT) {
  const candidate = Buffer.from(hashPassword(password, salt), 'hex');
  const expected = Buffer.from(hash || '', 'hex');
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}
