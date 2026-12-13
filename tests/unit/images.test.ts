import { describe, expect, it } from 'vitest'
import { detectImageMime, guestImageObjectPath } from '../../server/utils/images'

// Magic-byte signatures for each supported format.
const JPEG = [0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]
const WEBP = [0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50, 0x00]
const GIF = [0x47, 0x49, 0x46, 0x38, 0x39, 0x61]
const PDF = [0x25, 0x50, 0x44, 0x46, 0x2d]
const TEXT = Array.from('hello world', (c) => c.charCodeAt(0))

describe('detectImageMime', () => {
  it('detects JPEG, PNG and WebP by magic bytes', () => {
    expect(detectImageMime(new Uint8Array(JPEG))).toBe('image/jpeg')
    expect(detectImageMime(new Uint8Array(PNG))).toBe('image/png')
    expect(detectImageMime(new Uint8Array(WEBP))).toBe('image/webp')
  })

  it('rejects non-image content regardless of extension or declared type', () => {
    expect(detectImageMime(new Uint8Array(GIF))).toBeNull()
    expect(detectImageMime(new Uint8Array(PDF))).toBeNull()
    expect(detectImageMime(new Uint8Array(TEXT))).toBeNull()
    expect(detectImageMime(new Uint8Array([]))).toBeNull()
  })

  it('rejects truncated signatures', () => {
    expect(detectImageMime(new Uint8Array([0xff, 0xd8]))).toBeNull()
    expect(detectImageMime(new Uint8Array(WEBP.slice(0, 8)))).toBeNull()
  })
})

describe('guestImageObjectPath', () => {
  it('namespaces by guest id, uses a unique server-generated name and a safe extension', () => {
    const a = guestImageObjectPath('11111111-1111-4111-8111-111111111111', 'image/jpeg')
    const b = guestImageObjectPath('11111111-1111-4111-8111-111111111111', 'image/png')
    expect(a).toMatch(/^guests\/11111111-1111-4111-8111-111111111111\/[0-9a-f-]{36}\.jpg$/)
    expect(b).toMatch(/\.png$/)
    expect(a).not.toBe(guestImageObjectPath('11111111-1111-4111-8111-111111111111', 'image/jpeg'))
  })
})
