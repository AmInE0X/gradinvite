// Server utils rely on Nitro auto-imports (createError, etc.). In unit tests we
// import them from h3 and expose them on globalThis, matching runtime behaviour.
import { createError, getRequestHeader, getRequestIP, readMultipartFormData } from 'h3'

// Must be set before server/utils/tokens.ts is loaded.
process.env.TOKEN_ENCRYPTION_KEY ??= 'ab'.repeat(32)

const g = globalThis as unknown as Record<string, unknown>
g.createError ??= createError
g.getRequestHeader ??= getRequestHeader
g.getRequestIP ??= getRequestIP
g.readMultipartFormData ??= readMultipartFormData
