-- Per-guest personalized invitation image.
-- Stores the Storage object path (bucket: guest-invitation-images), never raw
-- bytes. Nullable + backward compatible: no existing data is touched, and every
-- current query keeps working (the column is simply absent from old selects).
alter table public.guests add column if not exists invitation_image_path text;

-- No RLS/policy change: guests is already RLS-enabled with deny-all policies
-- and revoked from anon/authenticated; access flows only through Nuxt server
-- routes using the service-role key.
