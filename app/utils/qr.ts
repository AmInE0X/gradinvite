/**
 * Client-side QR generation for guest invitation URLs.
 * Uses the exact personal invitation URL served by GET /api/admin/guests/[id]/link —
 * never a generic URL, and never a regenerated token.
 */

/** Filename-safe: strips invalid/fatal characters, keeps Arabic/French letters. */
export function sanitizeQrFilename(name: string): string {
  const cleaned = name
    // eslint-disable-next-line no-control-regex
    .replace(/[\\/:*?"<>|\x00-\x1f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60)
  return cleaned || 'invitee'
}

/** GradInvite_QR_[InviteeName].png */
export function guestQrFilename(firstName: string, lastName: string): string {
  const name = sanitizeQrFilename(`${firstName} ${lastName}`.trim())
  return `GradInvite_QR_${name}.png`
}

interface QrModules {
  size: number
  data: Uint8Array
}

/**
 * Fetch the raw QR module matrix for a URL (error correction H — survives up
 * to 30% damage in print). Extracted for testability: the matrix can be
 * validated without a browser canvas.
 */
export async function createQrModules(text: string): Promise<QrModules> {
  const QRCode = await import('qrcode')
  const qr = QRCode.create(text, { errorCorrectionLevel: 'H' })
  return { size: qr.modules.size, data: qr.modules.data }
}

const INK = '#111111'
const GOLD = '#b8912f'
const PAPER = '#ffffff'

export interface QrLayout {
  /** Pixels per module (including the 4-module quiet zone). */
  cell: number
  qrX: number
  qrY: number
  qrSize: number
  nameBand: number
  frame1: number
  frame2: number
}

/**
 * Pure geometry of the QR card — shared by the canvas renderer and the tests
 * that verify the printed layout actually scans.
 */
export function computeQrLayout(size: number, moduleCount: number): QrLayout {
  const nameBand = Math.round(size * 0.1)
  const outerPad = Math.round(size * 0.12)
  const avail = size - outerPad * 2 - nameBand
  const cell = Math.floor(avail / (moduleCount + 8))
  const qrSize = cell * (moduleCount + 8)
  const qrX = Math.round((size - qrSize) / 2)
  const qrY = Math.round((size - nameBand - qrSize) / 2)
  const f1 = Math.round(size * 0.022)
  const frame1 = f1
  const frame2 = f1 + Math.round(size * 0.014)
  return { cell, qrX, qrY, qrSize, nameBand, frame1, frame2 }
}

/**
 * Draw the premium QR card onto a canvas: white background, double gold frame,
 * solid high-contrast modules (no gradients/transparency), quiet zone of 4
 * modules, and the invitee's name below. Returns the canvas for preview or
 * PNG export.
 */
export async function renderGuestQrCanvas(url: string, name: string, size = 1024): Promise<HTMLCanvasElement> {
  const { size: moduleCount, data } = await createQrModules(url)
  const layout = computeQrLayout(size, moduleCount)

  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas-unavailable')

  // Background.
  ctx.fillStyle = PAPER
  ctx.fillRect(0, 0, size, size)

  // Double gold frame.
  ctx.strokeStyle = GOLD
  ctx.lineWidth = Math.round(size * 0.006)
  ctx.strokeRect(layout.frame1, layout.frame1, size - layout.frame1 * 2, size - layout.frame1 * 2)
  ctx.lineWidth = Math.max(1, Math.round(size * 0.002))
  ctx.strokeRect(layout.frame2, layout.frame2, size - layout.frame2 * 2, size - layout.frame2 * 2)

  // White plate behind the modules (guaranteed quiet zone).
  ctx.fillStyle = PAPER
  ctx.fillRect(layout.qrX, layout.qrY, layout.qrSize, layout.qrSize)

  // Solid modules — one fillRect per dark cell, no gradients or alpha.
  ctx.fillStyle = INK
  for (let row = 0; row < moduleCount; row++) {
    for (let col = 0; col < moduleCount; col++) {
      if (data[row * moduleCount + col]) {
        ctx.fillRect(layout.qrX + (col + 4) * layout.cell, layout.qrY + (row + 4) * layout.cell, layout.cell, layout.cell)
      }
    }
  }

  // Invitee name below the QR.
  ctx.fillStyle = INK
  ctx.font = `700 ${Math.round(size * 0.045)}px "Cairo", "Segoe UI", system-ui, sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(sanitizeQrFilename(name), size / 2, layout.qrY + layout.qrSize + layout.nameBand / 2)

  return canvas
}

/** Render + trigger an individual PNG download. Cleans up the object URL. */
export async function downloadGuestQr(url: string, firstName: string, lastName: string): Promise<void> {
  const canvas = await renderGuestQrCanvas(url, `${firstName} ${lastName}`.trim())
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('png-encode-failed')
  const objectUrl = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = objectUrl
  link.download = guestQrFilename(firstName, lastName)
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(objectUrl)
}
