import { describe, expect, it } from 'vitest'
import jsQR from 'jsqr'
import { computeQrLayout, createQrModules, guestQrFilename, sanitizeQrFilename } from '../../app/utils/qr'

const INVITE_URL = 'https://gradinvite.example.com/invite/0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef'

describe('sanitizeQrFilename', () => {
  it('strips filesystem-invalid characters but keeps Arabic and French letters', () => {
    expect(sanitizeQrFilename('أحمد/بن:*عالي?')).toBe('أحمدبنعالي')
    expect(sanitizeQrFilename('Marie-José "Dupont"')).toBe('Marie-José Dupont')
    expect(sanitizeQrFilename('  sp    ace  ')).toBe('sp ace')
  })

  it('caps length and never returns an empty name', () => {
    expect(sanitizeQrFilename('x'.repeat(100)).length).toBeLessThanOrEqual(60)
    expect(sanitizeQrFilename('///:*?"<>|')).toBe('invitee')
  })
})

describe('guestQrFilename', () => {
  it('follows the GradInvite_QR_[Name].png format', () => {
    expect(guestQrFilename('أماني', 'دليل')).toBe('GradInvite_QR_أماني دليل.png')
    expect(guestQrFilename('Jean-Luc', "O'Brien")).toBe("GradInvite_QR_Jean-Luc O'Brien.png")
  })
})

describe('createQrModules', () => {
  it('produces a square matrix for the invitation URL', async () => {
    const { size, data } = await createQrModules(INVITE_URL)
    expect(size).toBeGreaterThanOrEqual(21)
    expect(data.length).toBe(size * size)
  })
})

describe('printed QR layout scans correctly', () => {
  // Replicates renderGuestQrCanvas' drawing in a raw RGBA buffer (no canvas in
  // the test environment) using the shared computeQrLayout geometry, then
  // decodes it with jsQR — the same routine a phone scanner performs.
  function rasterize(size: number, modules: { size: number; data: Uint8Array }): Uint8ClampedArray {
    const layout = computeQrLayout(size, modules.size)
    const px = new Uint8ClampedArray(size * size * 4).fill(255)
    const dark = [17, 17, 17, 255]
    const setRect = (x: number, y: number, w: number, h: number) => {
      for (let yy = y; yy < y + h; yy++) {
        for (let xx = x; xx < x + w; xx++) {
          const i = (yy * size + xx) * 4
          px[i] = dark[0]
          px[i + 1] = dark[1]
          px[i + 2] = dark[2]
          px[i + 3] = 255
        }
      }
    }
    for (let row = 0; row < modules.size; row++) {
      for (let col = 0; col < modules.size; col++) {
        if (modules.data[row * modules.size + col]) {
          setRect(layout.qrX + (col + 4) * layout.cell, layout.qrY + (row + 4) * layout.cell, layout.cell, layout.cell)
        }
      }
    }
    return px
  }

  it('decodes back to the exact invitation URL at 1024px', async () => {
    const modules = await createQrModules(INVITE_URL)
    const px = rasterize(1024, modules)
    const decoded = jsQR(px, 1024, 1024)
    expect(decoded).not.toBeNull()
    expect(decoded?.data).toBe(INVITE_URL)
  })

  it('decodes a different guest URL to that guest only', async () => {
    const otherUrl = INVITE_URL.replace('abcdef', '123456')
    const modules = await createQrModules(otherUrl)
    const decoded = jsQR(rasterize(1024, modules), 1024, 1024)
    expect(decoded?.data).toBe(otherUrl)
    expect(decoded?.data).not.toBe(INVITE_URL)
  })

  it('keeps a quiet zone of at least 4 modules around the code', async () => {
    const modules = await createQrModules(INVITE_URL)
    const layout = computeQrLayout(1024, modules.size)
    expect(layout.qrX).toBeGreaterThanOrEqual(4 * layout.cell)
    expect(layout.qrY).toBeGreaterThanOrEqual(4 * layout.cell)
    expect(1024 - (layout.qrX + layout.qrSize)).toBeGreaterThanOrEqual(4 * layout.cell)
  })
})
