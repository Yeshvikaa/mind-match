import {
  supabase,
  hasOdysseyTables,
  odysseyFallbackStore,
  worldEventsFallback,
  hasSectorProgressTable,
  fallbackSectorProgress,
  auditLogsFallback
} from '../config/db.js';
import {
  LAB_CATEGORIES,
  getConfiguredGames,
  getLevelTier,
  getDailyBrainChallenges,
  labOverrides
} from '../services/brainLabCatalog.js';

export const STORY_CHAPTERS = [
  {
    id: 0,
    title: 'Prologue: Signal Corruption',
    speaker: 'ARIA-7 · Neural Command',
    dialogue: 'Explorer, THE NULL has breached the outer synapses. Four sectors are fracturing. Your mind is the ultimate weapon—reclaim the lost memories.',
    sectorId: 'sector_01'
  },
  {
    id: 1,
    title: 'Chapter I: Neon Cortex',
    speaker: 'THE MEMORY KEEPER',
    dialogue: 'Only patterns etched in light survive the Neon Cortex. Prove your spatial recall before the synth-grid collapses.',
    sectorId: 'sector_01'
  },
  {
    id: 2,
    title: 'Chapter II: Astral Drift',
    speaker: 'THE VOID WATCHER',
    dialogue: 'In zero-gravity space, landmarks drift. Anchor your mind across the 16 orbital nodes.',
    sectorId: 'sector_02'
  },
  {
    id: 3,
    title: 'Chapter III: Quantum Sanctum',
    speaker: 'QUANTUM SENTINEL',
    dialogue: 'Ancient holo-runes shift between states. Precision under pressure is the key to the Quantum Relic.',
    sectorId: 'sector_03'
  },
  {
    id: 4,
    title: 'Chapter IV: The Singularity',
    speaker: 'THE NULL',
    dialogue: 'I am entropy. Your memories will dissolve into static. Face the 32-tile Singularity if you dare.',
    sectorId: 'sector_04'
  },
  {
    id: 5,
    title: 'Epilogue: Neural Core Restored',
    speaker: 'ARIA-7 · Neural Command',
    dialogue: 'THE NULL is purged. The Neural Network shines at full bandwidth—and the Cyber Arena awaits true legends.',
    sectorId: 'sector_04'
  }
];

export const COSMETICS_CATALOG = [
  { id: 'neon-shell', category: 'armor', name: 'Neon Shell', rarity: 'Common', cost: 0, icon: '🛡️' },
  { id: 'cyber-vanguard', category: 'armor', name: 'Cyber Vanguard', rarity: 'Rare', cost: 40, icon: '🦾' },
  { id: 'quantum-plate', category: 'armor', name: 'Quantum Plate', rarity: 'Epic', cost: 90, icon: '⚡' },
  { id: 'singularity-aegis', category: 'armor', name: 'Singularity Aegis', rarity: 'Legendary', cost: 160, icon: '👑' },
  { id: 'prism-cut', category: 'hair', name: 'Prism Cut', rarity: 'Common', cost: 0, icon: '💇' },
  { id: 'holo-crest', category: 'hair', name: 'Holo Crest', rarity: 'Rare', cost: 30, icon: '✨' },
  { id: 'void-halo', category: 'hair', name: 'Void Halo', rarity: 'Epic', cost: 75, icon: '🌀' },
  { id: 'chrome-pulse', category: 'skin', name: 'Chrome Pulse', rarity: 'Common', cost: 0, icon: '🧬' },
  { id: 'astral-glow', category: 'skin', name: 'Astral Glow', rarity: 'Rare', cost: 50, icon: '🌌' },
  { id: 'Neural Initiate', category: 'title', name: 'Neural Initiate', rarity: 'Common', cost: 0, icon: '🎖️' },
  { id: 'Cortex Weaver', category: 'title', name: 'Cortex Weaver', rarity: 'Rare', cost: 45, icon: '🕸️' },
  { id: 'Singularity Slayer', category: 'title', name: 'Singularity Slayer', rarity: 'Legendary', cost: 140, icon: '⚔️' }
];

export const COMPANIONS_CATALOG = [
  { id: 'ECHO', name: 'ECHO', icon: '🤖', rarity: 'Common', ability: '+10% Neural XP gain on memory matches', unlockCost: 0, color: '#00E5FF' },
  { id: 'NOVA', name: 'NOVA', icon: '🦊', rarity: 'Rare', ability: '+15% Neural Shards on completed runs', unlockCost: 55, color: '#f59e0b' },
  { id: 'SPECTRA', name: 'SPECTRA', icon: '🦉', rarity: 'Epic', ability: 'Pattern detection insight boost (+5% accuracy bonus)', unlockCost: 85, color: '#9B5CFF' },
  { id: 'CHRONOS', name: 'CHRONOS', icon: '⏳', rarity: 'Epic', ability: '+1s Chrono Anchor freeze duration in expeditions', unlockCost: 110, color: '#267CFF' },
  { id: 'GLITCH', name: 'GLITCH', icon: '👾', rarity: 'Legendary', ability: 'Bonus shards during World Events & Boss runs', unlockCost: 150, color: '#C026FF' }
];

export const MISSIONS_CATALOG = [
  { id: 'daily_games_3', period: 'daily', title: 'Complete 3 Memory Games', target: 3, metric: 'gamesPlayed', xpReward: 120, shardReward: 25 },
  { id: 'daily_combo_5', period: 'daily', title: 'Achieve a 5-Match Combo or Streak', target: 1, metric: 'combo5', xpReward: 100, shardReward: 20 },
  { id: 'daily_expedition_1', period: 'daily', title: 'Complete 1 Neural Expedition', target: 1, metric: 'expeditions', xpReward: 110, shardReward: 30 },
  { id: 'weekly_minigames_3', period: 'weekly', title: 'Play 3 Cognitive Mini-Games', target: 3, metric: 'minigames', xpReward: 260, shardReward: 60 },
  { id: 'weekly_boss_1', period: 'weekly', title: 'Defeat Any Sector Guardian / Boss', target: 1, metric: 'bossWins', xpReward: 350, shardReward: 90 }
];

export const SKILL_TREE_CATALOG = [
  { id: 'synapse_boost', name: 'Synapse Overclock', cost: 30, effect: '+10% XP from all modes', icon: '⚡' },
  { id: 'shard_magnet', name: 'Shard Resonance', cost: 45, effect: '+15% Neural Shards earned', icon: '💠' },
  { id: 'relic_efficiency', name: 'Relic Mastery', cost: 60, effect: 'Reduced ability cooldowns in Casual Arena', icon: '🔮' },
  { id: 'null_ward', name: 'Null Ward', cost: 80, effect: '+15% Boss Battle damage multiplier', icon: '🛡️' }
];

export const POWERS_CATALOG = [
  { id: 'sonar_pulse', name: 'Sonar Pulse', icon: '📡', energyCost: 20, cooldownSec: 20, baseCost: 30, desc: 'Highlights 2 matching unflipped cards.' },
  { id: 'chrono_anchor', name: 'Chrono Anchor', icon: '⏳', energyCost: 25, cooldownSec: 25, baseCost: 45, desc: 'Freezes timer & distortion for 5s.' },
  { id: 'static_interference', name: 'Static Interference', icon: '⚡', energyCost: 30, cooldownSec: 18, baseCost: 50, desc: 'Disrupts opponent visuals in Cyber Arena.' },
  { id: 'phase_shift', name: 'Phase Shift', icon: '🌀', energyCost: 25, cooldownSec: 20, baseCost: 55, desc: 'Shifts card aura to confuse opponent tracking.' },
  { id: 'memory_shield', name: 'Memory Shield', icon: '🛡️', energyCost: 20, cooldownSec: 22, baseCost: 45, desc: 'Blocks incoming Static Interference.' },
  { id: 'quantum_reveal', name: 'Quantum Reveal', icon: '👁️', energyCost: 35, cooldownSec: 30, baseCost: 70, desc: 'Reveals a board tile without spending a turn.' }
];

export const BOSSES_CATALOG = [
  { id: 'memory_keeper', sectorId: 'sector_01', name: 'THE MEMORY KEEPER', title: 'Neon Cortex Guardian', maxHp: 300, accent: '#00E5FF', rewardTitle: 'Cortex Weaver', shardReward: 60, xpReward: 220 },
  { id: 'void_watcher', sectorId: 'sector_02', name: 'THE VOID WATCHER', title: 'Astral Drift Sentinel', maxHp: 450, accent: '#267CFF', rewardTitle: 'Astral Navigator', shardReward: 85, xpReward: 300 },
  { id: 'quantum_sentinel', sectorId: 'sector_03', name: 'QUANTUM SENTINEL', title: 'Quantum Sanctum Warden', maxHp: 600, accent: '#27F5A5', rewardTitle: 'Quantum Savant', shardReward: 110, xpReward: 400 },
  { id: 'the_null', sectorId: 'sector_04', name: 'THE NULL', title: 'Corruptor of the Neural Network', maxHp: 900, accent: '#C026FF', rewardTitle: 'Singularity Slayer', shardReward: 180, xpReward: 650 }
];

export const SEASON_REWARDS = [
  { level: 1, title: 'Initiate Cache', xpRequired: 0, shardReward: 25 },
  { level: 2, title: 'Cyber Vanguard Unlock', xpRequired: 200, shardReward: 40 },
  { level: 3, title: 'Quantum Flux', xpRequired: 450, shardReward: 60 },
  { level: 4, title: 'Void Resonance', xpRequired: 800, shardReward: 90 },
  { level: 5, title: 'Neural Legend Cache', xpRequired: 1200, shardReward: 150 }
];

const defaultOdysseyState = (userId) => ({
  user_id: userId,
  xp: 0,
  level: 1,
  prestige: 0,
  season_xp: 0,
  season_level: 1,
  ranked_elo: 1000,
  ranked_tier: 'Bronze',
  active_title: 'Neural Initiate',
  intro_seen: false,
  story_chapter: 0,
  avatar: { gender: 'cyber-f', armor: 'neon-shell', hair: 'prism-cut', color: '#00E5FF', skin: 'chrome-pulse' },
  unlocked_cosmetics: ['neon-shell', 'prism-cut', 'chrome-pulse', 'Neural Initiate'],
  equipped_companion: 'ECHO',
  companions: { ECHO: { unlocked: true, level: 1, xp: 0 } },
  skill_tree: [],
  missions_progress: { gamesPlayed: 0, combo5: 0, expeditions: 0, minigames: 0, bossWins: 0 },
  claimed_missions: [],
  claimed_season_rewards: [],
  equipped_powers: ['sonar_pulse', 'chrono_anchor'],
  power_levels: { sonar_pulse: 1, chrono_anchor: 1, static_interference: 0, phase_shift: 0, memory_shield: 0, quantum_reveal: 0 },
  settings: { sfxVolume: 1, musicVolume: 0.5, hapticsEnabled: true, reducedMotion: false }
});

export const computeLevelFromXp = (xp) => Math.max(1, Math.floor(xp / 250) + 1);
export const computeSeasonLevelFromXp = (sxp) => {
  let lvl = 1;
  for (const r of SEASON_REWARDS) {
    if (sxp >= r.xpRequired) lvl = r.level;
  }
  return lvl;
};

export const computeRankTier = (elo) => {
  if (elo >= 2400) return 'Neural Legend';
  if (elo >= 2100) return 'Grandmaster';
  if (elo >= 1850) return 'Master';
  if (elo >= 1600) return 'Diamond';
  if (elo >= 1400) return 'Platinum';
  if (elo >= 1250) return 'Gold';
  if (elo >= 1100) return 'Silver';
  return 'Bronze';
};

export const getOrCreateOdysseyState = async (userId) => {
  if (hasOdysseyTables) {
    const { data } = await supabase
      .from('player_odyssey_state')
      .select('*')
      .eq('user_id', userId)
      .single();
    if (data) return data;
    const fresh = defaultOdysseyState(userId);
    const { data: inserted } = await supabase
      .from('player_odyssey_state')
      .insert(fresh)
      .select('*')
      .single();
    return inserted || fresh;
  }
  if (!odysseyFallbackStore.has(userId)) {
    odysseyFallbackStore.set(userId, defaultOdysseyState(userId));
  }
  return odysseyFallbackStore.get(userId);
};

export const saveOdysseyState = async (userId, updates) => {
  const current = await getOrCreateOdysseyState(userId);
  const next = { ...current, ...updates, updated_at: new Date().toISOString() };
  next.level = computeLevelFromXp(next.xp);
  next.season_level = computeSeasonLevelFromXp(next.season_xp);
  next.ranked_tier = computeRankTier(next.ranked_elo);

  if (hasOdysseyTables) {
    const { data, error } = await supabase
      .from('player_odyssey_state')
      .upsert(next, { onConflict: 'user_id' })
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data;
  }
  odysseyFallbackStore.set(userId, next);
  return next;
};

const getShardsAndRelics = async (userId) => {
  if (hasSectorProgressTable) {
    const { data } = await supabase.from('sector_progress').select('neural_shards, unlocked_relics').eq('user_id', userId);
    const rows = data || [];
    const shards = rows.length > 0 ? rows.reduce((m, r) => Math.max(m, r.neural_shards || 0), 0) : 35;
    const relicSet = new Set();
    rows.forEach(r => (r.unlocked_relics || []).forEach(rel => relicSet.add(rel)));
    return { shards, unlockedRelics: Array.from(relicSet) };
  }
  if (!fallbackSectorProgress.has(userId)) {
    fallbackSectorProgress.set(userId, { rows: [], neuralShards: 35, unlockedRelics: [] });
  }
  const st = fallbackSectorProgress.get(userId);
  return { shards: st.neuralShards, unlockedRelics: st.unlockedRelics };
};

const addShards = async (userId, delta) => {
  const { shards, unlockedRelics } = await getShardsAndRelics(userId);
  const newShards = Math.max(0, shards + delta);
  if (hasSectorProgressTable) {
    const { data: existing } = await supabase.from('sector_progress').select('id').eq('user_id', userId).limit(1);
    if (!existing || existing.length === 0) {
      await supabase.from('sector_progress').insert({
        user_id: userId,
        sector_id: 'sector_01',
        stars_earned: 0,
        best_time_ms: 999999,
        neural_shards: newShards,
        unlocked_relics: unlockedRelics
      });
    } else {
      await supabase.from('sector_progress').update({ neural_shards: newShards }).eq('user_id', userId);
    }
  } else {
    const st = fallbackSectorProgress.get(userId);
    st.neuralShards = newShards;
  }
  return newShards;
};

const logAudit = async (actorId, action, details = {}) => {
  if (hasOdysseyTables) {
    await supabase.from('audit_logs').insert({ actor_id: actorId, action, details });
  } else {
    auditLogsFallback.unshift({ id: `aud_${Date.now()}`, actor_id: actorId, action, details, created_at: new Date().toISOString() });
  }
};

export const getOdysseyState = async (req, res) => {
  try {
    const state = await getOrCreateOdysseyState(req.user._id);
    const { shards } = await getShardsAndRelics(req.user._id);

    let events = worldEventsFallback;
    if (hasOdysseyTables) {
      const { data } = await supabase
        .from('world_events')
        .select('*')
        .eq('is_active', true)
        .gt('ends_at', new Date().toISOString())
        .order('created_at', { ascending: false });
      if (data && data.length > 0) events = data;
    }

    res.json({
      success: true,
      state,
      neuralShards: shards,
      catalogs: {
        storyChapters: STORY_CHAPTERS,
        cosmetics: COSMETICS_CATALOG,
        companions: COMPANIONS_CATALOG,
        missions: MISSIONS_CATALOG,
        skillTree: SKILL_TREE_CATALOG,
        powers: POWERS_CATALOG,
        bosses: BOSSES_CATALOG,
        seasonRewards: SEASON_REWARDS
      },
      worldEvents: events
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const advanceStory = async (req, res) => {
  const { chapter, introSeen } = req.body;
  try {
    const current = await getOrCreateOdysseyState(req.user._id);
    const updates = {};
    if (introSeen !== undefined) updates.intro_seen = Boolean(introSeen);
    if (chapter !== undefined) updates.story_chapter = Math.max(current.story_chapter, parseInt(chapter, 10) || 0);
    const state = await saveOdysseyState(req.user._id, updates);
    res.json({ success: true, state });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateAvatar = async (req, res) => {
  const { buyCosmeticId, equip } = req.body;
  try {
    const current = await getOrCreateOdysseyState(req.user._id);
    let unlocked = [...(current.unlocked_cosmetics || [])];
    let shards = (await getShardsAndRelics(req.user._id)).shards;

    if (buyCosmeticId) {
      const item = COSMETICS_CATALOG.find(c => c.id === buyCosmeticId);
      if (!item) return res.status(404).json({ success: false, message: 'Cosmetic not found' });
      if (!unlocked.includes(buyCosmeticId)) {
        if (shards < item.cost) {
          return res.status(400).json({ success: false, message: `Need ${item.cost} Neural Shards` });
        }
        shards = await addShards(req.user._id, -item.cost);
        unlocked.push(buyCosmeticId);
      }
    }

    const nextAvatar = { ...(current.avatar || {}) };
    let nextTitle = current.active_title;
    if (equip) {
      if (equip.gender) nextAvatar.gender = equip.gender;
      if (equip.color) nextAvatar.color = equip.color;
      if (equip.armor && unlocked.includes(equip.armor)) nextAvatar.armor = equip.armor;
      if (equip.hair && unlocked.includes(equip.hair)) nextAvatar.hair = equip.hair;
      if (equip.skin && unlocked.includes(equip.skin)) nextAvatar.skin = equip.skin;
      if (equip.title && unlocked.includes(equip.title)) nextTitle = equip.title;
    }

    const state = await saveOdysseyState(req.user._id, {
      avatar: nextAvatar,
      unlocked_cosmetics: unlocked,
      active_title: nextTitle
    });
    res.json({ success: true, state, neuralShards: shards });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const companionAction = async (req, res) => {
  const { companionId, action } = req.body; // action: 'unlock' | 'equip' | 'unequip' | 'upgrade'
  const compMeta = COMPANIONS_CATALOG.find(c => c.id === companionId);
  if (!compMeta && action !== 'unequip') {
    return res.status(404).json({ success: false, message: 'Companion not found' });
  }

  try {
    const current = await getOrCreateOdysseyState(req.user._id);
    const companions = { ...(current.companions || {}) };
    let equipped = current.equipped_companion;
    let shards = (await getShardsAndRelics(req.user._id)).shards;

    if (action === 'unequip') {
      equipped = null;
    } else if (action === 'unlock') {
      if (!companions[companionId]?.unlocked) {
        if (shards < compMeta.unlockCost) {
          return res.status(400).json({ success: false, message: `Need ${compMeta.unlockCost} Neural Shards` });
        }
        shards = await addShards(req.user._id, -compMeta.unlockCost);
        companions[companionId] = { unlocked: true, level: 1, xp: 0 };
      }
      equipped = companionId;
    } else if (action === 'equip') {
      if (!companions[companionId]?.unlocked) {
        return res.status(400).json({ success: false, message: 'Companion not unlocked yet' });
      }
      equipped = companionId;
    } else if (action === 'upgrade') {
      if (!companions[companionId]?.unlocked) {
        return res.status(400).json({ success: false, message: 'Unlock companion first' });
      }
      const upgradeCost = (companions[companionId].level || 1) * 35;
      if (shards < upgradeCost) {
        return res.status(400).json({ success: false, message: `Need ${upgradeCost} Neural Shards to upgrade` });
      }
      shards = await addShards(req.user._id, -upgradeCost);
      companions[companionId] = {
        ...companions[companionId],
        level: (companions[companionId].level || 1) + 1
      };
    }

    const state = await saveOdysseyState(req.user._id, {
      companions,
      equipped_companion: equipped
    });
    res.json({ success: true, state, neuralShards: shards });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const claimMission = async (req, res) => {
  const { missionId } = req.body;
  const mission = MISSIONS_CATALOG.find(m => m.id === missionId);
  if (!mission) {
    return res.status(404).json({ success: false, message: 'Mission not found' });
  }

  try {
    const current = await getOrCreateOdysseyState(req.user._id);
    const claimed = [...(current.claimed_missions || [])];
    if (claimed.includes(missionId)) {
      return res.status(400).json({ success: false, message: 'Mission reward already claimed' });
    }
    const progress = (current.missions_progress || {})[mission.metric] || 0;
    if (progress < mission.target) {
      return res.status(400).json({ success: false, message: `Mission incomplete (${progress}/${mission.target})` });
    }

    claimed.push(missionId);
    const shards = await addShards(req.user._id, mission.shardReward);
    const state = await saveOdysseyState(req.user._id, {
      claimed_missions: claimed,
      xp: current.xp + mission.xpReward,
      season_xp: current.season_xp + mission.xpReward
    });

    res.json({
      success: true,
      message: `🎁 Claimed +${mission.xpReward} XP & +${mission.shardReward} Shards!`,
      state,
      neuralShards: shards
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const claimSeasonReward = async (req, res) => {
  const { level } = req.body;
  const reward = SEASON_REWARDS.find(r => r.level === Number(level));
  if (!reward) {
    return res.status(404).json({ success: false, message: 'Season tier not found' });
  }

  try {
    const current = await getOrCreateOdysseyState(req.user._id);
    const claimed = [...(current.claimed_season_rewards || [])];
    if (claimed.includes(reward.level)) {
      return res.status(400).json({ success: false, message: 'Season reward already claimed' });
    }
    if (current.season_xp < reward.xpRequired) {
      return res.status(400).json({ success: false, message: `Requires ${reward.xpRequired} Season XP` });
    }

    claimed.push(reward.level);
    const shards = await addShards(req.user._id, reward.shardReward);
    const state = await saveOdysseyState(req.user._id, { claimed_season_rewards: claimed });

    res.json({
      success: true,
      message: `🏆 Claimed Season Tier ${reward.level}: +${reward.shardReward} Shards!`,
      state,
      neuralShards: shards
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const unlockSkillNode = async (req, res) => {
  const { skillId } = req.body;
  const node = SKILL_TREE_CATALOG.find(s => s.id === skillId);
  if (!node) return res.status(404).json({ success: false, message: 'Skill node not found' });

  try {
    const current = await getOrCreateOdysseyState(req.user._id);
    const tree = [...(current.skill_tree || [])];
    if (tree.includes(skillId)) {
      return res.json({ success: true, message: 'Skill already active', state: current });
    }
    const { shards } = await getShardsAndRelics(req.user._id);
    if (shards < node.cost) {
      return res.status(400).json({ success: false, message: `Need ${node.cost} Neural Shards` });
    }
    const newShards = await addShards(req.user._id, -node.cost);
    tree.push(skillId);
    const state = await saveOdysseyState(req.user._id, { skill_tree: tree });
    res.json({ success: true, message: `⚡ Activated ${node.name}!`, state, neuralShards: newShards });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const upgradePower = async (req, res) => {
  const { powerId } = req.body;
  const power = POWERS_CATALOG.find(p => p.id === powerId);
  if (!power) return res.status(404).json({ success: false, message: 'Power not found' });

  try {
    const current = await getOrCreateOdysseyState(req.user._id);
    const levels = { ...(current.power_levels || {}) };
    const currentLvl = levels[powerId] || 0;
    const cost = power.baseCost + currentLvl * 25;
    const { shards } = await getShardsAndRelics(req.user._id);
    if (shards < cost) {
      return res.status(400).json({ success: false, message: `Need ${cost} Neural Shards` });
    }
    const newShards = await addShards(req.user._id, -cost);
    levels[powerId] = currentLvl + 1;
    const equipped = Array.from(new Set([...(current.equipped_powers || []), powerId])).slice(0, 4);
    const state = await saveOdysseyState(req.user._id, { power_levels: levels, equipped_powers: equipped });
    res.json({ success: true, message: `${power.icon} ${power.name} upgraded to Lv.${levels[powerId]}!`, state, neuralShards: newShards });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const completeMiniGame = async (req, res) => {
  const { mode, score, accuracy, timeMs } = req.body;
  if (!mode || score === undefined) {
    return res.status(400).json({ success: false, message: 'Missing mini-game parameters' });
  }

  try {
    const current = await getOrCreateOdysseyState(req.user._id);
    const xpEarned = Math.max(30, Math.min(250, Math.round(score / 10) + (accuracy >= 80 ? 35 : 0)));
    const shardsEarned = Math.max(10, Math.min(60, Math.round(score / 25)));

    const progress = { ...(current.missions_progress || {}) };
    progress.minigames = (progress.minigames || 0) + 1;
    progress.gamesPlayed = (progress.gamesPlayed || 0) + 1;

    const newShards = await addShards(req.user._id, shardsEarned);
    const state = await saveOdysseyState(req.user._id, {
      xp: current.xp + xpEarned,
      season_xp: current.season_xp + xpEarned,
      missions_progress: progress
    });

    await logAudit(req.user._id, 'MINIGAME_COMPLETE', { mode, score, accuracy, timeMs });

    res.json({
      success: true,
      xpEarned,
      shardsEarned,
      neuralShards: newShards,
      state
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const completeBossBattle = async (req, res) => {
  const { bossId, victory, damageDealt, phasesCleared, timeMs } = req.body;
  const boss = BOSSES_CATALOG.find(b => b.id === bossId);
  if (!boss) {
    return res.status(404).json({ success: false, message: 'Boss not found' });
  }

  try {
    const current = await getOrCreateOdysseyState(req.user._id);
    const xpEarned = victory ? boss.xpReward : Math.round(boss.xpReward * 0.25);
    const shardsEarned = victory ? boss.shardReward : 10;

    const progress = { ...(current.missions_progress || {}) };
    if (victory) {
      progress.bossWins = (progress.bossWins || 0) + 1;
      progress.expeditions = (progress.expeditions || 0) + 1;
    }

    const unlocked = [...(current.unlocked_cosmetics || [])];
    if (victory && boss.rewardTitle && !unlocked.includes(boss.rewardTitle)) {
      unlocked.push(boss.rewardTitle);
    }

    if (hasOdysseyTables) {
      await supabase.from('boss_battle_results').insert({
        user_id: req.user._id,
        boss_id: bossId,
        victory: Boolean(victory),
        damage_dealt: damageDealt || 0,
        phases_cleared: phasesCleared || 0,
        time_ms: timeMs || 0
      });
    }

    const newShards = await addShards(req.user._id, shardsEarned);
    const state = await saveOdysseyState(req.user._id, {
      xp: current.xp + xpEarned,
      season_xp: current.season_xp + xpEarned,
      missions_progress: progress,
      unlocked_cosmetics: unlocked,
      story_chapter: victory && bossId === 'the_null' ? Math.max(current.story_chapter, 5) : current.story_chapter
    });

    res.json({
      success: true,
      victory: Boolean(victory),
      xpEarned,
      shardsEarned,
      rewardTitle: victory ? boss.rewardTitle : null,
      neuralShards: newShards,
      state
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateSettings = async (req, res) => {
  try {
    const current = await getOrCreateOdysseyState(req.user._id);
    const nextSettings = { ...(current.settings || {}), ...req.body };
    const state = await saveOdysseyState(req.user._id, { settings: nextSettings });
    res.json({ success: true, state });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getBrainLabCatalog = async (req, res) => {
  try {
    const current = await getOrCreateOdysseyState(req.user._id);
    const progress = current.missions_progress || {};
    const today = new Date().toISOString().slice(0, 10);
    const dailyRecord = progress.dailyLabCompleted?.date === today
      ? progress.dailyLabCompleted
      : { date: today, completedIds: [] };

    res.json({
      success: true,
      categories: LAB_CATEGORIES,
      games: getConfiguredGames(),
      dailyChallenges: getDailyBrainChallenges(),
      labProgress: progress.labProgress || {},
      dailyCompleted: dailyRecord.completedIds || [],
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const completeBrainLabLevel = async (req, res) => {
  try {
    const {
      gameId,
      level = 1,
      score = 0,
      accuracy = 100,
      hintsUsed = 0,
      mistakes = 0,
      timeMs = 0,
      dailyId = null,
    } = req.body;

    const games = getConfiguredGames();
    const game = games.find(g => g.id === gameId);
    if (!game) {
      return res.status(404).json({ success: false, message: 'Brain game not found' });
    }
    if (!game.enabled) {
      return res.status(403).json({ success: false, message: 'This training module is currently disabled by admin' });
    }

    const clampedLevel = Math.max(1, Math.min(game.maxLevel || 30, Number(level) || 1));
    const current = await getOrCreateOdysseyState(req.user._id);
    const progress = { ...(current.missions_progress || {}) };
    const labProgress = { ...(progress.labProgress || {}) };
    const gameProg = labProgress[gameId] || { highestLevel: 0, bestScore: 0, starsByLevel: {}, totalClears: 0 };

    const stars = accuracy >= 90 && hintsUsed === 0 && mistakes <= 1 ? 3 : accuracy >= 70 ? 2 : 1;
    const prevStars = gameProg.starsByLevel?.[clampedLevel] || 0;
    const isFirstClear = prevStars === 0;

    const tier = getLevelTier(clampedLevel);
    const mult = game.rewardMultiplier || 1;
    let xpEarned = isFirstClear
      ? Math.round((tier.xpBase + clampedLevel * 4) * mult)
      : Math.round(tier.xpBase * 0.2);
    let shardsEarned = isFirstClear
      ? Math.round((tier.shardBase + stars * 2) * mult)
      : 0;

    const today = new Date().toISOString().slice(0, 10);
    const dailyRecord = progress.dailyLabCompleted?.date === today
      ? { date: today, completedIds: [...(progress.dailyLabCompleted.completedIds || [])] }
      : { date: today, completedIds: [] };

    let dailyBonusGranted = false;
    if (dailyId && !dailyRecord.completedIds.includes(dailyId)) {
      const dailyList = getDailyBrainChallenges();
      const match = dailyList.find(d => d.dailyId === dailyId && d.gameId === gameId);
      if (match) {
        dailyRecord.completedIds.push(dailyId);
        xpEarned += match.bonusXp;
        shardsEarned += match.bonusShards;
        dailyBonusGranted = true;
      }
    }

    labProgress[gameId] = {
      highestLevel: Math.max(gameProg.highestLevel || 0, clampedLevel),
      bestScore: Math.max(gameProg.bestScore || 0, Math.round(score)),
      starsByLevel: {
        ...(gameProg.starsByLevel || {}),
        [clampedLevel]: Math.max(prevStars, stars),
      },
      totalClears: (gameProg.totalClears || 0) + 1,
    };

    progress.labProgress = labProgress;
    progress.dailyLabCompleted = dailyRecord;
    progress.minigames = (progress.minigames || 0) + 1;

    // Update 5-axis cognitive profile averages from Brain Lab performance
    const AXIS_KEY_MAP = {
      'Spatial Accuracy': 'spatialAccuracy',
      'Recall Speed': 'recallSpeed',
      Retention: 'retention',
      'Attention Focus': 'attentionFocus',
      'Stress Resilience': 'stressResilience',
    };
    const axisScores = { ...(progress.labAxisScores || {}) };
    const perfScore = Math.max(40, Math.min(100, Math.round(accuracy)));
    (game.axes || []).forEach(axisLabel => {
      const key = AXIS_KEY_MAP[axisLabel];
      if (key) {
        const prev = typeof axisScores[key] === 'number' ? axisScores[key] : perfScore;
        axisScores[key] = Math.round(prev * 0.65 + perfScore * 0.35);
      }
    });
    progress.labAxisScores = axisScores;

    if (hasOdysseyTables) {
      try {
        await supabase.from('brain_lab_completions').insert({
          user_id: req.user._id,
          game_id: gameId,
          level: clampedLevel,
          score: Math.round(score),
          accuracy: Math.round(accuracy),
          attempts: 1 + Number(mistakes || 0),
          completed: true,
          time_ms: Math.round(timeMs || 0),
          hints_used: Number(hintsUsed || 0),
          xp_awarded: xpEarned,
          shards_awarded: shardsEarned,
          stars,
        });
      } catch {
        // Non-fatal if brain_lab_completions table not yet migrated
      }
    }

    const newShards = shardsEarned > 0 ? await addShards(req.user._id, shardsEarned) : await addShards(req.user._id, 0);
    const state = await saveOdysseyState(req.user._id, {
      xp: current.xp + xpEarned,
      season_xp: current.season_xp + xpEarned,
      missions_progress: progress,
    });

    res.json({
      success: true,
      gameId,
      level: clampedLevel,
      tier: tier.tier,
      stars,
      isFirstClear,
      dailyBonusGranted,
      xpEarned,
      shardsEarned,
      neuralShards: newShards,
      gameProgress: labProgress[gameId],
      dailyCompleted: dailyRecord.completedIds,
      state,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateAdminLabConfig = async (req, res) => {
  try {
    const { gameId, enabled, rewardMultiplier } = req.body;
    const base = getConfiguredGames().find(g => g.id === gameId);
    if (!base) {
      return res.status(404).json({ success: false, message: 'Game not found' });
    }
    labOverrides[gameId] = {
      ...(labOverrides[gameId] || {}),
      ...(typeof enabled === 'boolean' ? { enabled } : {}),
      ...(typeof rewardMultiplier === 'number' ? { rewardMultiplier: Math.max(0.5, Math.min(3, rewardMultiplier)) } : {}),
    };
    const logEntry = {
      actor_id: req.user._id,
      action: `LAB_CONFIG_${gameId.toUpperCase()}`,
      details: labOverrides[gameId],
      created_at: new Date().toISOString(),
    };
    auditLogsFallback.unshift(logEntry);
    if (hasOdysseyTables) {
      await supabase.from('audit_logs').insert(logEntry);
    }
    res.json({ success: true, games: getConfiguredGames() });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
