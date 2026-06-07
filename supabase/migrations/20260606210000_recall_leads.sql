-- Recall lead-gen schema.
-- Four tables that back Ava's nurture flow end-to-end:
--   leads             -- the durable record per prospect
--   lead_messages     -- raw transcript turns (user + assistant)
--   lead_events       -- structured events (created, qualified, handed_off, …)
--   meeting_requests  -- handoff queue for human AEs

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- leads
-- ----------------------------------------------------------------------------
create table if not exists leads (
  id            text primary key default ('L-' || substr(gen_random_uuid()::text, 1, 8)),
  name          text,
  company       text,
  title         text,
  email         text,
  score         int  not null default 0,
  status        text not null default 'new'
    check (status in ('new', 'qualified', 'nurture', 'disqualified')),
  source        text not null default 'voice',
  summary       text,
  next_touch_at timestamptz,
  created_at    timestamptz not null default now(),
  last_touch_at timestamptz not null default now()
);

create index if not exists leads_status_next_touch_idx
  on leads (status, next_touch_at)
  where status = 'nurture';

-- ----------------------------------------------------------------------------
-- lead_messages — raw transcript
-- ----------------------------------------------------------------------------
create table if not exists lead_messages (
  id       bigserial primary key,
  lead_id  text not null references leads(id) on delete cascade,
  speaker  text not null check (speaker in ('user', 'assistant', 'system')),
  text     text not null,
  at       timestamptz not null default now()
);

create index if not exists lead_messages_lead_idx on lead_messages (lead_id, at);

-- ----------------------------------------------------------------------------
-- lead_events — structured timeline
-- ----------------------------------------------------------------------------
create table if not exists lead_events (
  id       bigserial primary key,
  lead_id  text not null references leads(id) on delete cascade,
  kind     text not null,  -- created | qualified | nurture_scheduled |
                            -- nurture_email_sent | handed_off | disqualified | …
  payload  jsonb,
  at       timestamptz not null default now()
);

create index if not exists lead_events_lead_idx on lead_events (lead_id, at);

-- ----------------------------------------------------------------------------
-- meeting_requests — handoff queue
-- ----------------------------------------------------------------------------
create table if not exists meeting_requests (
  id              bigserial primary key,
  lead_id         text not null references leads(id) on delete cascade,
  requested_by    text not null default 'ava',  -- 'ava' | 'human'
  status          text not null default 'pending'
    check (status in ('pending', 'scheduled', 'declined')),
  reason          text,
  suggested_times jsonb,
  notes           text,
  at              timestamptz not null default now()
);

create index if not exists meeting_requests_status_idx
  on meeting_requests (status, at)
  where status = 'pending';

-- ----------------------------------------------------------------------------
-- RLS — block direct browser writes; agent uses the service_role key.
-- The browser can READ leads + events + meeting_requests for the /leads page.
-- ----------------------------------------------------------------------------
alter table leads             enable row level security;
alter table lead_messages     enable row level security;
alter table lead_events       enable row level security;
alter table meeting_requests  enable row level security;

-- Read-only for anon (browser); replace with auth.uid()-scoped policies once
-- you wire authentication.
create policy "anon can read leads"            on leads            for select using (true);
create policy "anon can read lead_messages"    on lead_messages    for select using (true);
create policy "anon can read lead_events"      on lead_events      for select using (true);
create policy "anon can read meeting_requests" on meeting_requests for select using (true);
