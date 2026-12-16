import { supabase, hasSectorProgressTable, fallbackSectorProgress } from '../config/db.js';

export const SECTORS = [
  {
    id: 'sector_01',
    code: '01',
    name: 'Neon Cortex',
    subtitle: 'Cyber Synth-Grid',
    difficulty: 'easy',
    pairs: 4,
    theme: 'neon-brain',
    shardReward: 25,
    threeStarMaxTimeMs: 22000,
    twoStarMaxTimeMs: 38000,
    accent: '#7c3aed',
    description: 'Calibrate your neural pathways on a crisp 4×2 synth-grid.'
  },
  {
    id: 'sector_02',
    code: '02',
    name: 'Astral Drift',
    subtitle: 'Zero-G Cosmic Drift',
    difficulty: 'medium',
    pairs: 8,
    theme: 'space-nebula',
    shardReward: 40,
    threeStarMaxTimeMs: 48000,
    twoStarMaxTimeMs: 75000,
    accent: '#06b6d4',
    description: 'Navigate 16 drifting orbital nodes under rising memory load.'
  },
  {
    id: 'sector_03',
    code: '03',
    name: 'Quantum Sanctum',
    subtitle: 'Encrypted Holo-Runes',
    difficulty: 'hard',
    pairs: 12,
    theme: 'magic-runes',
    shardReward: 65,
    threeStarMaxTimeMs: 85000,
    twoStarMaxTimeMs: 125000,
    accent: '#10b981',
    description: 'Decode 24 holo-runes with high spatial precision.'
  },
  {
    id: 'sector_04',
    code: '04',
    name: 'The Singularity',
    subtitle: 'Boss Tier · Glitch & Distortion',
    difficulty: 'singularity',
    pairs: 16,
    theme: 'retro-pixel',
    shardReward: 100,
    threeStarMaxTimeMs: 130000,
    twoStarMaxTimeMs: 185000,
    accent: '#ec4899',
    isBoss: true,
    description: '32-tile boss matrix with Glitch Tiles that scramble nearby cards after repeated mismatches and Time Distortion pulses.'
  }
];

export const RELICS = [
  {
    id: 'sonar_pulse',
    name: 'Sonar Pulse',
    icon: '📡',
    cost: 30,
    description: 'Briefly highlights 2 unflipped matching cards (0.8s) once per match.'
  },
  {
    id: 'chrono_anchor',
    name: 'Chrono Anchor',
    icon: '⏳',
    cost: 45,
    description: 'Freezes timer & distortion pressure for 5s once per match.'
  }
];

const getUserFallbackState = (userId) => {
  if (!fallbackSectorProgress.has(userId)) {
    fallbackSectorProgress.set(userId, {
      rows: [],
      neuralShards: 35, // starter shards so players can test Sonar Pulse early
      unlockedRelics: []
    });
  }
  return fallbackSectorProgress.get(userId);
};

// @desc    Get Neural Expeditions sectors, progress, shards, and relics
// @route   GET /api/expeditions
// @access  Private
export const getExpeditions = async (req, res) => {
  try {
    let progressRows = [];
    let neuralShards = 35;
    let unlockedRelics = [];

    if (hasSectorProgressTable) {
      const { data, error } = await supabase
        .from('sector_progress')
        .select('*')
        .eq('user_id', req.user._id);

      if (error) throw new Error(error.message);
      progressRows = data || [];

      if (progressRows.length > 0) {
        neuralShards = progressRows.reduce((max, r) => Math.max(max, r.neural_shards || 0), 0);
        const relicSet = new Set();
        progressRows.forEach(r => (r.unlocked_relics || []).forEach(rel => relicSet.add(rel)));
        unlockedRelics = Array.from(relicSet);
      }
    } else {
      const state = getUserFallbackState(req.user._id);
      progressRows = state.rows;
      neuralShards = state.neuralShards;
      unlockedRelics = state.unlockedRelics;
    }

    const sectorsWithProgress = SECTORS.map(sec => {
      const match = progressRows.find(r => r.sector_id === sec.id);
      return {
        ...sec,
        starsEarned: match?.stars_earned || 0,
        bestTimeMs: match?.best_time_ms && match.best_time_ms < 999999 ? match.best_time_ms : null
      };
    });

    res.json({
      success: true,
      sectors: sectorsWithProgress,
      relics: RELICS,
      neuralShards,
      unlockedRelics
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Complete a sector run and award stars + Neural Shards
// @route   POST /api/expeditions/complete
// @access  Private
export const completeSector = async (req, res) => {
  const { sectorId, timeMs } = req.body;
  const sector = SECTORS.find(s => s.id === sectorId);

  if (!sector || timeMs === undefined) {
    return res.status(400).json({ success: false, message: 'Invalid sectorId or timeMs' });
  }

  try {
    let stars = 1;
    if (timeMs <= sector.threeStarMaxTimeMs) stars = 3;
    else if (timeMs <= sector.twoStarMaxTimeMs) stars = 2;

    const shardsEarned = sector.shardReward + (stars - 1) * 15;

    if (hasSectorProgressTable) {
      const { data: allRows } = await supabase
        .from('sector_progress')
        .select('*')
        .eq('user_id', req.user._id);

      const existingRows = allRows || [];
      const currentShards = existingRows.length > 0
        ? existingRows.reduce((m, r) => Math.max(m, r.neural_shards || 0), 0)
        : 35;
      const newTotalShards = currentShards + shardsEarned;
      const relicSet = new Set();
      existingRows.forEach(r => (r.unlocked_relics || []).forEach(rel => relicSet.add(rel)));
      const unlockedRelics = Array.from(relicSet);

      const currentSector = existingRows.find(r => r.sector_id === sectorId);
      const bestStars = Math.max(currentSector?.stars_earned || 0, stars);
      const bestTime = Math.min(currentSector?.best_time_ms || 999999, timeMs);

      const { error: upsertErr } = await supabase
        .from('sector_progress')
        .upsert({
          user_id: req.user._id,
          sector_id: sectorId,
          stars_earned: bestStars,
          best_time_ms: bestTime,
          neural_shards: newTotalShards,
          unlocked_relics: unlockedRelics,
          updated_at: new Date().toISOString()
        }, { onConflict: 'user_id,sector_id' });

      if (upsertErr) throw new Error(upsertErr.message);

      // Sync shared neural_shards across user's sector rows
      await supabase
        .from('sector_progress')
        .update({ neural_shards: newTotalShards, unlocked_relics: unlockedRelics })
        .eq('user_id', req.user._id);

      return res.json({
        success: true,
        starsEarned: stars,
        shardsEarned,
        neuralShards: newTotalShards,
        unlockedRelics
      });
    }

    // Safe fallback
    const state = getUserFallbackState(req.user._id);
    state.neuralShards += shardsEarned;
    const idx = state.rows.findIndex(r => r.sector_id === sectorId);
    if (idx === -1) {
      state.rows.push({
        sector_id: sectorId,
        stars_earned: stars,
        best_time_ms: timeMs,
        neural_shards: state.neuralShards,
        unlocked_relics: state.unlockedRelics
      });
    } else {
      state.rows[idx].stars_earned = Math.max(state.rows[idx].stars_earned, stars);
      state.rows[idx].best_time_ms = Math.min(state.rows[idx].best_time_ms, timeMs);
    }

    res.json({
      success: true,
      starsEarned: stars,
      shardsEarned,
      neuralShards: state.neuralShards,
      unlockedRelics: state.unlockedRelics
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Unlock a Neural Relic using Neural Shards
// @route   POST /api/expeditions/unlock-relic
// @access  Private
export const unlockRelic = async (req, res) => {
  const { relicId } = req.body;
  const relic = RELICS.find(r => r.id === relicId);

  if (!relic) {
    return res.status(404).json({ success: false, message: 'Relic not found' });
  }

  try {
    if (hasSectorProgressTable) {
      const { data: allRows } = await supabase
        .from('sector_progress')
        .select('*')
        .eq('user_id', req.user._id);

      const existingRows = allRows || [];
      const currentShards = existingRows.length > 0
        ? existingRows.reduce((m, r) => Math.max(m, r.neural_shards || 0), 0)
        : 35;
      const relicSet = new Set();
      existingRows.forEach(r => (r.unlocked_relics || []).forEach(rel => relicSet.add(rel)));

      if (relicSet.has(relicId)) {
        return res.json({ success: true, message: `${relic.name} already unlocked!`, neuralShards: currentShards, unlockedRelics: Array.from(relicSet) });
      }
      if (currentShards < relic.cost) {
        return res.status(400).json({ success: false, message: `Need ${relic.cost} Neural Shards (you have ${currentShards}).` });
      }

      const newShards = currentShards - relic.cost;
      relicSet.add(relicId);
      const updatedRelics = Array.from(relicSet);

      if (existingRows.length === 0) {
        await supabase.from('sector_progress').insert({
          user_id: req.user._id,
          sector_id: 'sector_01',
          stars_earned: 0,
          best_time_ms: 999999,
          neural_shards: newShards,
          unlocked_relics: updatedRelics
        });
      } else {
        await supabase
          .from('sector_progress')
          .update({ neural_shards: newShards, unlocked_relics: updatedRelics })
          .eq('user_id', req.user._id);
      }

      return res.json({
        success: true,
        message: `✨ Unlocked ${relic.name}!`,
        neuralShards: newShards,
        unlockedRelics: updatedRelics
      });
    }

    const state = getUserFallbackState(req.user._id);
    if (state.unlockedRelics.includes(relicId)) {
      return res.json({ success: true, message: `${relic.name} already unlocked!`, neuralShards: state.neuralShards, unlockedRelics: state.unlockedRelics });
    }
    if (state.neuralShards < relic.cost) {
      return res.status(400).json({ success: false, message: `Need ${relic.cost} Neural Shards (you have ${state.neuralShards}).` });
    }

    state.neuralShards -= relic.cost;
    state.unlockedRelics.push(relicId);

    res.json({
      success: true,
      message: `✨ Unlocked ${relic.name}!`,
      neuralShards: state.neuralShards,
      unlockedRelics: state.unlockedRelics
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
