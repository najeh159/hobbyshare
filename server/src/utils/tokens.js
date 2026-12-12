import crypto from 'node:crypto';

/**
 * Creates an opaque token for email links. Only the SHA-256 hash is stored, so
 * a database leak cannot be replayed to verify or reset an account.
 */
export function createOneTimeToken() {
  const token = crypto.randomBytes(32).toString('hex');
  return { token, hash: hashToken(token) };
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}
