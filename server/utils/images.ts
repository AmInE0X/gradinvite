export const GUEST_IMAGE_BUCKET = 'guest-invitation-images'
export const GUEST_IMAGE_MAX_BYTES = 5 * 1024 * 1024

const IMAGE_TYPES = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
} as const

export type GuestImageMime = keyof typeof IMAGE_TYPES

/**
 * Magic-byte sniffing — client MIME types and file extensions are never
 * trusted. Returns the detected MIME type or null for anything that is not
 * a JPEG, PNG or WebP image.
 */
export function detectImageMime(bytes: Uint8Array): GuestImageMime | null {
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
  ) {
    return 'image/jpeg'
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
    bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
  ) {
    return 'image/png'
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) {
    return 'image/webp'
  }
  return null
}

export function guestImageExt(mime: GuestImageMime): string {
  return IMAGE_TYPES[mime]
}

/**
 * guests/<guestId>/<random-uuid>.<ext> — the object name is fully server
 * generated (no client filename ever reaches storage), unique per upload, and
 * namespaced by guest id so one guest's object can never overwrite another's.
 */
export function guestImageObjectPath(guestId: string, mime: GuestImageMime): string {
  return `guests/${guestId}/${crypto.randomUUID()}.${guestImageExt(mime)}`
}

/**
 * Download a guest image from storage and stream it to the client. The magic
 * bytes are re-checked so nothing that is not an image ever leaves the server.
 * Caller is responsible for having authorized the request.
 */
export async function sendGuestImage(event: Parameters<typeof setResponseHeaders>[0], path: string, cacheControl: string): Promise<Uint8Array> {
  const { data, error } = await getServiceSupabase()
    .storage
    .from(GUEST_IMAGE_BUCKET)
    .download(path)
  if (error || !data) {
    throw createError({ statusCode: 404, statusMessage: 'Image not found' })
  }
  const bytes = new Uint8Array(await data.arrayBuffer())
  const mime = detectImageMime(bytes)
  if (!mime) {
    throw createError({ statusCode: 404, statusMessage: 'Image not found' })
  }
  setResponseHeader(event, 'content-type', mime)
  setResponseHeader(event, 'content-length', bytes.byteLength)
  setResponseHeader(event, 'cache-control', cacheControl)
  setResponseHeader(event, 'x-content-type-options', 'nosniff')
  return bytes
}
