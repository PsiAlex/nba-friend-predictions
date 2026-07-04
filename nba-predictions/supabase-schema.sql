-- Run this once in Supabase: Project > SQL Editor > New query > paste all > Run

create table if not exists picks (
  user_name text primary key,
  picks jsonb not null default '{}'::jsonb,
  locked boolean not null default false,
  locked_at timestamptz
);

insert into picks (user_name) values
  ('Alex'), ('Axel'), ('Luis'), ('Jonas')
on conflict (user_name) do nothing;

create table if not exists standings (
  team text primary key,
  conference text not null,
  seed int not null,
  category text not null,
  updated_at timestamptz not null default now()
);

create table if not exists trades (
  id bigserial primary key,
  team_a text not null,
  team_b text not null,
  opened_at timestamptz not null default now(),
  closes_at timestamptz not null,
  note text,
  created_by text
);

-- Row Level Security: locked down. All access goes through the server
-- using the service role key, which bypasses RLS. This just makes sure
-- nothing can read/write these tables directly from a browser.
alter table picks enable row level security;
alter table standings enable row level security;
alter table trades enable row level security;
