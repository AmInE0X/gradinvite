-- GradInvite — initial schema
-- All access goes through Nuxt server routes using the service-role key.
-- RLS is enabled on every table with NO public policies, so anon/authenticated
-- clients are denied; only the service role (server side) can read/write.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Shared trigger: keep updated_at current
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- event_settings (single row managed through /api/admin/settings)
-- ---------------------------------------------------------------------------
create table public.event_settings (
  id uuid primary key default gen_random_uuid(),
  event_name text not null,
  event_name_ar text,
  event_name_fr text,
  description_ar text,
  description_fr text,
  event_date timestamptz,
  venue_ar text,
  venue_fr text,
  venue_address text,
  cover_image text,
  primary_color text not null default '#4E2A84',
  allow_rsvp_update boolean not null default true,
  default_max_attendees integer not null default 2
    constraint event_settings_default_max_attendees_positive check (default_max_attendees > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger event_settings_set_updated_at
  before update on public.event_settings
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- guests
-- ---------------------------------------------------------------------------
create table public.guests (
  id uuid primary key default gen_random_uuid(),
  first_name text not null
    constraint guests_first_name_not_blank check (length(btrim(first_name)) between 1 and 100),
  last_name text not null
    constraint guests_last_name_not_blank check (length(btrim(last_name)) between 1 and 100),
  phone text,
  email text,
  token_hash text not null unique
    constraint guests_token_hash_format check (length(token_hash) = 64),
  invitation_status text not null default 'pending'
    constraint guests_invitation_status_allowed check (invitation_status in ('pending', 'sent', 'viewed')),
  rsvp_status text not null default 'pending'
    constraint guests_rsvp_status_allowed check (rsvp_status in ('pending', 'confirmed', 'declined')),
  attendance_count integer not null default 0
    constraint guests_attendance_non_negative check (attendance_count >= 0),
  max_attendees integer not null default 2
    constraint guests_max_attendees_positive check (max_attendees > 0),
  rsvp_note text
    constraint guests_rsvp_note_len check (length(rsvp_note) <= 1000),
  responded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index guests_rsvp_status_idx on public.guests (rsvp_status);
create index guests_invitation_status_idx on public.guests (invitation_status);
create index guests_created_at_idx on public.guests (created_at);
create index guests_names_idx on public.guests (lower(first_name), lower(last_name));

create trigger guests_set_updated_at
  before update on public.guests
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- invitation_events (activity log: viewed, rsvp_confirmed, rsvp_declined,
-- link_regenerated)
-- ---------------------------------------------------------------------------
create table public.invitation_events (
  id uuid primary key default gen_random_uuid(),
  guest_id uuid not null references public.guests (id) on delete cascade,
  event_type text not null
    constraint invitation_events_type_allowed check (
      event_type in ('viewed', 'rsvp_confirmed', 'rsvp_declined', 'link_regenerated')
    ),
  created_at timestamptz not null default now()
);

create index invitation_events_guest_created_idx on public.invitation_events (guest_id, created_at desc);
create index invitation_events_type_created_idx on public.invitation_events (event_type, created_at desc);

-- ---------------------------------------------------------------------------
-- Lock down: RLS on, no policies (deny-all for anon/authenticated), and
-- revoke table privileges as defense in depth.
-- ---------------------------------------------------------------------------
alter table public.event_settings enable row level security;
alter table public.guests enable row level security;
alter table public.invitation_events enable row level security;

revoke all on public.event_settings from anon, authenticated;
revoke all on public.guests from anon, authenticated;
revoke all on public.invitation_events from anon, authenticated;
