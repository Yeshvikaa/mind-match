-- Mind Match: Neural Odyssey — Complete PostgreSQL Schema for Supabase
-- Paste and run this entire script in your Supabase Dashboard -> SQL Editor.
-- Safe to re-run (idempotent: uses IF NOT EXISTS and guarded seed inserts).

create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. CORE TABLES
-- ============================================================================

-- Users Table
create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  username text unique not null,
  email text unique,
  password text,
  is_guest boolean not null default false,
  avatar_seed text not null default 'avatar-1',
  theme text not null default 'dark',
  card_theme text not null default 'neon-brain',
  sound_enabled boolean not null default true,
  role text not null default 'user',
  stats jsonb not null default '{
    "gamesPlayed": 0,
    "gamesWon": 0,
    "totalMoves": 0,
    "totalTime": 0,
    "avgCompletionTime": 0,
    "bestTimeEasy": 9999,
    "bestTimeMedium": 9999,
    "bestTimeHard": 9999,
    "bestScore": 0,
    "points": 0
  }'::jsonb,
  achievements_unlocked jsonb not null default '[]'::jsonb,
  daily_streak jsonb not null default '{"count": 0, "lastActive": null}'::jsonb,
  created_at timestamptz not null default now()
);

-- Game Sessions Table
create table if not exists public.game_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete cascade,
  difficulty text not null,
  moves integer not null,
  time_spent integer not null,
  score integer not null,
  flip_log jsonb not null default '[]'::jsonb,
  ai_analytics jsonb not null default '{}'::jsonb,
  is_multiplayer boolean not null default false,
  multiplayer_opponent_id text,
  created_at timestamptz not null default now()
);

-- Scores (Leaderboard) Table
create table if not exists public.scores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete cascade,
  username text not null,
  score integer not null,
  difficulty text not null,
  time_spent integer not null,
  moves integer not null,
  created_at timestamptz not null default now()
);

-- Challenges Table
create table if not exists public.challenges (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  difficulty text not null,
  target_time integer not null,
  target_moves integer not null,
  points_reward integer not null default 100,
  is_active boolean not null default true,
  expiry_date timestamptz not null,
  created_at timestamptz not null default now()
);

-- Sector Progress (Neural Expeditions) Table
create table if not exists public.sector_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete cascade,
  sector_id text not null,
  stars_earned integer not null default 0,
  best_time_ms integer not null default 999999,
  neural_shards integer not null default 0,
  unlocked_relics jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  unique(user_id, sector_id)
);

-- ============================================================================
-- 2. NEURAL ODYSSEY EXPANSION TABLES
-- ============================================================================

-- Player Odyssey State (XP, Level, Avatar, Companions, Missions, Relics, Settings)
create table if not exists public.player_odyssey_state (
  user_id uuid primary key references public.users(id) on delete cascade,
  xp integer not null default 0,
  level integer not null default 1,
  prestige integer not null default 0,
  season_xp integer not null default 0,
  season_level integer not null default 1,
  ranked_elo integer not null default 1000,
  ranked_tier text not null default 'Bronze',
  active_title text not null default 'Neural Initiate',
  intro_seen boolean not null default false,
  story_chapter integer not null default 0,
  avatar jsonb not null default '{"gender":"cyber-f","armor":"neon-shell","hair":"prism-cut","color":"#00E5FF","skin":"chrome-pulse"}'::jsonb,
  unlocked_cosmetics jsonb not null default '["neon-shell","prism-cut","chrome-pulse","Neural Initiate"]'::jsonb,
  equipped_companion text,
  companions jsonb not null default '{"ECHO":{"unlocked":true,"level":1,"xp":0}}'::jsonb,
  skill_tree jsonb not null default '[]'::jsonb,
  missions_progress jsonb not null default '{}'::jsonb,
  claimed_missions jsonb not null default '[]'::jsonb,
  claimed_season_rewards jsonb not null default '[]'::jsonb,
  equipped_powers jsonb not null default '["sonar_pulse","chrono_anchor"]'::jsonb,
  power_levels jsonb not null default '{"sonar_pulse":1,"chrono_anchor":1,"static_interference":0,"phase_shift":0,"memory_shield":0,"quantum_reveal":0}'::jsonb,
  settings jsonb not null default '{"sfxVolume":1,"musicVolume":0.5,"hapticsEnabled":true,"reducedMotion":false}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Boss Battle Results
create table if not exists public.boss_battle_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete cascade,
  boss_id text not null,
  victory boolean not null,
  damage_dealt integer not null default 0,
  phases_cleared integer not null default 0,
  time_ms integer not null default 0,
  created_at timestamptz not null default now()
);

-- Dynamic World Events
create table if not exists public.world_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null,
  title text not null,
  description text not null,
  reward_multiplier real not null default 1.5,
  is_active boolean not null default true,
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null default (now() + interval '7 days'),
  created_at timestamptz not null default now()
);

-- Clans & Members
create table if not exists public.clans (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  tag text unique not null,
  description text not null default '',
  leader_id uuid references public.users(id) on delete set null,
  total_points integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.clan_members (
  id uuid primary key default gen_random_uuid(),
  clan_id uuid references public.clans(id) on delete cascade,
  user_id uuid unique references public.users(id) on delete cascade,
  role text not null default 'member',
  joined_at timestamptz not null default now()
);

-- Friendships
create table if not exists public.friendships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete cascade,
  friend_id uuid references public.users(id) on delete cascade,
  status text not null default 'accepted',
  created_at timestamptz not null default now(),
  unique(user_id, friend_id)
);

-- Multiplayer Match History
create table if not exists public.match_history (
  id uuid primary key default gen_random_uuid(),
  room_code text not null,
  mode text not null default 'casual',
  winner_id uuid references public.users(id) on delete set null,
  host_name text not null,
  guest_name text not null,
  host_score integer not null default 0,
  guest_score integer not null default 0,
  created_at timestamptz not null default now()
);

-- Admin Audit Logs
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.users(id) on delete set null,
  action text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Brain Lab Completions (Per-Game, Per-Level Audit & Personal Bests)
create table if not exists public.brain_lab_completions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete cascade,
  game_id text not null,
  level integer not null,
  score integer not null default 0,
  accuracy integer not null default 100,
  attempts integer not null default 1,
  completed boolean not null default true,
  time_ms integer not null default 0,
  hints_used integer not null default 0,
  xp_awarded integer not null default 0,
  shards_awarded integer not null default 0,
  stars integer not null default 1,
  completed_at timestamptz not null default now()
);

-- ============================================================================
-- 3. INDEXES
-- ============================================================================

create index if not exists idx_scores_diff_score on public.scores (difficulty, score desc, time_spent asc);
create index if not exists idx_sessions_user_created on public.game_sessions (user_id, created_at desc);
create index if not exists idx_challenges_active_expiry on public.challenges (is_active, expiry_date);
create index if not exists idx_sector_progress_user on public.sector_progress (user_id, sector_id);
create index if not exists idx_boss_user on public.boss_battle_results (user_id, created_at desc);
create index if not exists idx_world_events_active on public.world_events (is_active, ends_at);
create index if not exists idx_match_history_created on public.match_history (created_at desc);
create index if not exists idx_brain_lab_user_game on public.brain_lab_completions (user_id, game_id, level);

-- ============================================================================
-- 4. DEFAULT SEEDS
-- ============================================================================

insert into public.challenges (title, description, difficulty, target_time, target_moves, points_reward, is_active, expiry_date)
select 'Quick Reflexes', 'Complete an Easy game in under 20 seconds.', 'easy', 20, 12, 100, true, now() + interval '30 days'
where not exists (select 1 from public.challenges);

insert into public.challenges (title, description, difficulty, target_time, target_moves, points_reward, is_active, expiry_date)
select 'Mind over Grid', 'Complete a Medium game with fewer than 22 moves.', 'medium', 50, 22, 250, true, now() + interval '30 days'
where (select count(*) from public.challenges) = 1;

insert into public.challenges (title, description, difficulty, target_time, target_moves, points_reward, is_active, expiry_date)
select 'Grandmaster Recall', 'Match all cards on Hard difficulty with an AI Visual Accuracy above 85%.', 'hard', 120, 50, 500, true, now() + interval '30 days'
where (select count(*) from public.challenges) = 2;

insert into public.world_events (event_type, title, description, reward_multiplier, is_active, ends_at)
select 'DOUBLE_SHARD_WEEKEND', 'Neural Surge: Double Shard Flux', 'All Expeditions & Mini-Games grant +50% bonus Neural Shards and Season XP.', 1.5, true, now() + interval '14 days'
where not exists (select 1 from public.world_events);

-- ============================================================================
-- 5. PERMISSIONS (Backend Express API access)
-- ============================================================================

alter table public.users disable row level security;
alter table public.game_sessions disable row level security;
alter table public.scores disable row level security;
alter table public.challenges disable row level security;
alter table public.sector_progress disable row level security;
alter table public.player_odyssey_state disable row level security;
alter table public.boss_battle_results disable row level security;
alter table public.world_events disable row level security;
alter table public.clans disable row level security;
alter table public.clan_members disable row level security;
alter table public.friendships disable row level security;
alter table public.match_history disable row level security;
alter table public.audit_logs disable row level security;
alter table public.brain_lab_completions disable row level security;

grant usage on schema public to postgres, anon, authenticated, service_role;
grant all on all tables in schema public to postgres, anon, authenticated, service_role;
grant all on all sequences in schema public to postgres, anon, authenticated, service_role;
