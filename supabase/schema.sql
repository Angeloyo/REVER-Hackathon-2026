-- REVER Hackathon schema

create table teams (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  number int unique,
  eliminated boolean default false,
  created_at timestamptz default now()
);

create table phases (
  id serial primary key,
  name text not null,
  active boolean default false,
  started_at timestamptz,
  ended_at timestamptz
);

create table submissions (
  id uuid primary key default gen_random_uuid(),
  team_id uuid references teams(id) not null,
  phase_id int references phases(id) not null,
  challenge_code text not null,
  payload jsonb not null,
  is_correct boolean default false,
  submitted_at timestamptz default now()
);

create table solutions (
  id uuid primary key default gen_random_uuid(),
  phase_id int references phases(id) not null,
  challenge_code text not null,
  team_number int,
  expected jsonb not null,
  unique (phase_id, challenge_code, team_number)
);

create table timer (
  id int primary key default 1 check (id = 1),
  duration_seconds int not null default 1800,
  started_at timestamptz,
  paused_remaining_seconds int
);

-- Seed the 3 phases
insert into phases (name) values ('UI'), ('Backend'), ('Data');

-- Seed timer row
insert into timer (id) values (1);
