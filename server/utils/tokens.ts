import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'

/**
 * Invitation tokens: 64-char hex (32 random bytes).
 * - DB stores only the SHA-256 hash for lookup (guests.token_hash).
 * - The raw token is stored AES-256-GCM encrypted (guests.token_encrypted)
 *   so the admin can re-share the link. It is decrypted only through
 *   GET /api/admin/guests/:id/link.
 */
export function generateInvitationToken(): { raw: string; hash: string; encrypted: string } {
  const raw = randomBytes(32).toString('hex')
  return { raw, hash: tokenHash(raw), encrypted: encryptToken(raw) }
}

export function tokenHash(raw: string): string {
  return createHash('sha256').update(raw).digest('hex')
}

function getEncryptionKey(): Buffer {
  const hex = process.env.TOKEN_ENCRYPTION_KEY
  if (!hex || !/^[0-9a-fA-F]{64}$/.test(hex)) {
    throw createError({ statusCode: 500, statusMessage: 'TOKEN_ENCRYPTION_KEY must be 64 hex characters' })
  }
  return Buffer.from(hex, 'hex')
}

export function encryptToken(raw: string): string {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', getEncryptionKey(), iv)
  const ciphertext = Buffer.concat([cipher.update(raw, 'utf8'), cipher.final()])
  return Buffer.concat([iv, cipher.getAuthTag(), ciphertext]).toString('base64')
}

export function decryptToken(payload: string): string {
  const data = Buffer.from(payload, 'base64')
  const iv = data.subarray(0, 12)
  const tag = data.subarray(12, 28)
  const ciphertext = data.subarray(28)
  const decipher = createDecipheriv('aes-256-gcm', getEncryptionKey(), iv)
  decipher.setAuthTag(tag)
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8')
}
