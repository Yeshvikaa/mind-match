import { createClient } from '@supabase/supabase-js';

export let supabase = null;
export let hasSectorProgressTable = false;
export let hasOdysseyTables = false;

// In-memory fallbacks when optional migration tables haven't been executed yet
export const fallbackSectorProgress = new Map();
export const odysseyFallbackStore = new Map();
export const worldEventsFallback = [
  {
    id: 'evt_surge_1',
    event_type: 'DOUBLE_SHARD_WEEKEND',
    title: 'Neural Surge: Double Shard Flux',
    description: 'All Expeditions & Cognitive Mini-Games grant +50% bonus Neural Shards and Season XP.',
    reward_multiplier: 1.5,
    is_active: true,
    starts_at: new Date().toISOString(),
    ends_at: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString()
  }
];
export const clansFallback = [
  {
    id: 'clan_nexus',
    name: 'Cyber Nexus',
    tag: 'NXS',
    description: 'Elite neural explorers defending Sector 01.',
    total_points: 2450,
    members: []
  },
  {
    id: 'clan_void',
    name: 'Void Breakers',
    tag: 'VOID',
    description: 'Specialists in high-speed Singularity boss runs.',
    total_points: 1980,
    members: []
  }
];
export const friendsFallback = new Map();
export const matchHistoryFallback = [];
export const auditLogsFallback = [];

export const mapSupabaseUser = (row) => {
  if (!row) return null;
  return {
    _id: row.id,
    username: row.username,
    email: row.email,
    password: row.password,
    isGuest: row.is_guest,
    avatarSeed: row.avatar_seed,
    theme: row.theme,
    cardTheme: row.card_theme,
    soundEnabled: row.sound_enabled,
    role: row.role,
    stats: row.stats,
    achievementsUnlocked: row.achievements_unlocked || [],
    dailyStreak: row.daily_streak || { count: 0, lastActive: null },
    createdAt: row.created_at
  };
};

export const connectDB = async () => {
  const sbUrl = process.env.SUPABASE_URL;
  const sbKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!sbUrl || !sbKey || sbUrl.includes('your-project') || sbKey.includes('your_service_role_key')) {
    throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in backend/.env');
  }

  const normalizedUrl = new URL(sbUrl.trim()).origin;
  const client = createClient(normalizedUrl, sbKey.trim(), {
    auth: { persistSession: false, autoRefreshToken: false }
  });

  const { error } = await client.from('users').select('id').limit(1);
  if (error) {
    throw new Error(`Supabase connection failed: ${error.message}`);
  }

  const { error: sectorErr } = await client.from('sector_progress').select('id').limit(1);
  if (!sectorErr) {
    hasSectorProgressTable = true;
  } else {
    console.warn('⚠️ sector_progress table not yet migrated in Supabase; using safe fallback.');
  }

  const { error: odysseyErr } = await client.from('player_odyssey_state').select('user_id').limit(1);
  if (!odysseyErr) {
    hasOdysseyTables = true;
  } else {
    console.warn('⚠️ Odyssey expansion tables not yet migrated; using safe in-memory fallback until supabase_schema.sql is run.');
  }

  supabase = client;
  console.log('✅ Supabase connected successfully!');
};
