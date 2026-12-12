-- Guests need the raw invitation token preserved in recoverable encrypted form
-- (AES-256-GCM, see server/utils/tokens.ts) so the admin can re-share links
-- without weakening the SHA-256 lookup hash.
alter table public.guests add column if not exists token_encrypted text;

-- updated_at trigger already exists on this table.
