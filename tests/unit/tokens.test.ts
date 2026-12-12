import { describe, expect, it } from 'vitest'
import { decryptToken, encryptToken, generateInvitationToken, tokenHash } from '../../server/utils/tokens'

describe('tokenHash', () => {
  it('produces the known SHA-256 digest', () => {
    expect(tokenHash('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    )
  })
})

describe('generateInvitationToken', () => {
  it('returns a 64-char hex raw token', () => {
    const { raw } = generateInvitationToken()
    expect(raw).toMatch(/^[0-9a-f]{64}$/)
  })

  it('hashes the raw token for DB lookup', () => {
    const { raw, hash } = generateInvitationToken()
    expect(hash).toBe(tokenHash(raw))
  })

  it('encrypts the raw token and round-trips through decryptToken', () => {
    const { raw, encrypted } = generateInvitationToken()
    expect(decryptToken(encrypted)).toBe(raw)
  })

  it('never repeats a token', () => {
    const a = generateInvitationToken().raw
    const b = generateInvitationToken().raw
    expect(a).not.toBe(b)
  })
})

describe('encryptToken / decryptToken', () => {
  it('round-trips an arbitrary string', () => {
    const value = 'ünïcode token value 123'
    expect(decryptToken(encryptToken(value))).toBe(value)
  })

  it('rejects a tampered ciphertext (GCM auth tag)', () => {
    const payload = Buffer.from(encryptToken('secret'), 'base64')
    payload[payload.length - 1] ^= 0xff
    expect(() => decryptToken(payload.toString('base64'))).toThrow()
  })
})
