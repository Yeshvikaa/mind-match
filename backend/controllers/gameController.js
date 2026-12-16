import { analyzeGameplayLog } from '../services/aiEngine.js';
import { supabase, mapSupabaseUser } from '../config/db.js';
import { getOrCreateOdysseyState, saveOdysseyState } from './odysseyController.js';

const achievementsList = [
  { id: 'ach_1', name: 'First Match', description: 'Complete your first memory card game.', badgeUrl: '🥇' },
  { id: 'ach_2', name: 'Speed Demon', description: 'Complete a card match game in under 45 seconds.', badgeUrl: '⚡' },
  { id: 'ach_3', name: 'Perfect Vision', description: 'Match all cards with 0 visual backtracking errors.', badgeUrl: '👁️' },
  { id: 'ach_4', name: 'Match Master', description: 'Achieve 10 total game completions.', badgeUrl: '👑' }
];

const runAchievementsEvaluator = (user, session, aiStats) => {
  const newUnlocks = [];
  const currentUnlockedIds = user.achievementsUnlocked.map(a => a.achievementId);

  if (!currentUnlockedIds.includes('ach_1') && user.stats.gamesPlayed >= 1) {
    newUnlocks.push({ achievementId: 'ach_1', unlockedAt: new Date() });
  }
  if (!currentUnlockedIds.includes('ach_2') && session.timeSpent < 45) {
    newUnlocks.push({ achievementId: 'ach_2', unlockedAt: new Date() });
  }
  if (!currentUnlockedIds.includes('ach_3') && aiStats.spatialAccuracy === 100 && session.difficulty !== 'easy') {
    newUnlocks.push({ achievementId: 'ach_3', unlockedAt: new Date() });
  }
  if (!currentUnlockedIds.includes('ach_4') && user.stats.gamesPlayed >= 10) {
    newUnlocks.push({ achievementId: 'ach_4', unlockedAt: new Date() });
  }

  return newUnlocks;
};

// @desc    Save a completed game session & evaluate performance
// @route   POST /api/game/session
// @access  Private
export const saveGameSession = async (req, res) => {
  const { difficulty, moves, timeSpent, score, flipLog, isMultiplayer, opponentId } = req.body;

  if (difficulty === undefined || moves === undefined || timeSpent === undefined || score === undefined) {
    return res.status(400).json({ success: false, message: 'Missing game session parameters' });
  }

  try {
    const aiStats = analyzeGameplayLog(flipLog, difficulty);

    const { data: userRow, error: userErr } = await supabase
      .from('users')
      .select('*')
      .eq('id', req.user._id)
      .single();

    if (userErr || !userRow) {
      return res.status(404).json({ success: false, message: 'User profile not found' });
    }

    const user = mapSupabaseUser(userRow);
    user.stats.gamesPlayed += 1;
    user.stats.gamesWon += 1;
    user.stats.totalMoves += moves;
    user.stats.totalTime += timeSpent;
    user.stats.avgCompletionTime = Math.round(user.stats.totalTime / user.stats.gamesPlayed);

    if (score > user.stats.bestScore) user.stats.bestScore = score;
    if (difficulty === 'easy' && timeSpent < user.stats.bestTimeEasy) user.stats.bestTimeEasy = timeSpent;
    if (difficulty === 'medium' && timeSpent < user.stats.bestTimeMedium) user.stats.bestTimeMedium = timeSpent;
    if (difficulty === 'hard' && timeSpent < user.stats.bestTimeHard) user.stats.bestTimeHard = timeSpent;

    user.stats.points += score + (difficulty === 'singularity' ? 350 : difficulty === 'hard' ? 200 : difficulty === 'medium' ? 100 : 50);

    const newlyUnlocked = runAchievementsEvaluator(user, { difficulty, timeSpent }, aiStats);
    if (newlyUnlocked.length > 0) {
      user.achievementsUnlocked = [...user.achievementsUnlocked, ...newlyUnlocked];
      user.stats.points += newlyUnlocked.length * 200;
    }

    const { error: updateErr } = await supabase
      .from('users')
      .update({
        stats: user.stats,
        achievements_unlocked: user.achievementsUnlocked
      })
      .eq('id', req.user._id);
    if (updateErr) throw new Error(updateErr.message);

    const { data: sessionRow, error: sesErr } = await supabase
      .from('game_sessions')
      .insert({
        user_id: req.user._id,
        difficulty,
        moves,
        time_spent: timeSpent,
        score,
        flip_log: flipLog || [],
        ai_analytics: aiStats,
        is_multiplayer: isMultiplayer || false,
        multiplayer_opponent_id: opponentId || null
      })
      .select('*')
      .single();
    if (sesErr) throw new Error(sesErr.message);

    const { error: scoreErr } = await supabase
      .from('scores')
      .insert({
        user_id: req.user._id,
        username: req.user.username,
        score,
        difficulty,
        time_spent: timeSpent,
        moves
      });
    if (scoreErr) throw new Error(scoreErr.message);

    // Update Odyssey XP & mission progress safely
    try {
      const odyssey = await getOrCreateOdysseyState(req.user._id);
      const xpGain = difficulty === 'singularity' ? 160 : difficulty === 'hard' ? 110 : difficulty === 'medium' ? 75 : 50;
      const progress = { ...(odyssey.missions_progress || {}) };
      progress.gamesPlayed = (progress.gamesPlayed || 0) + 1;
      if ((req.body.maxCombo || 0) >= 5) {
        progress.combo5 = (progress.combo5 || 0) + 1;
      }
      await saveOdysseyState(req.user._id, {
        xp: odyssey.xp + xpGain,
        season_xp: odyssey.season_xp + xpGain,
        missions_progress: progress
      });
    } catch {
      // Non-fatal if odyssey state update fails
    }

    res.status(201).json({
      success: true,
      session: {
        _id: sessionRow.id,
        userId: sessionRow.user_id,
        difficulty: sessionRow.difficulty,
        moves: sessionRow.moves,
        timeSpent: sessionRow.time_spent,
        score: sessionRow.score,
        flipLog: sessionRow.flip_log,
        aiAnalytics: sessionRow.ai_analytics,
        isMultiplayer: sessionRow.is_multiplayer,
        multiplayerOpponentId: sessionRow.multiplayer_opponent_id,
        createdAt: sessionRow.created_at
      },
      newAchievements: newlyUnlocked.map(un => achievementsList.find(a => a.id === un.achievementId)),
      userStats: user.stats
    });
  } catch (error) {
    console.error('Error saving game session:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get cognitive report history & dashboard data
// @route   GET /api/game/stats
// @access  Private
export const getStats = async (req, res) => {
  try {
    const { data: rows, error } = await supabase
      .from('game_sessions')
      .select('*')
      .eq('user_id', req.user._id)
      .order('created_at', { ascending: false })
      .limit(10);
    if (error) throw new Error(error.message);

    const cognitiveTrend = (rows || []).map(r => ({
      date: r.created_at,
      difficulty: r.difficulty,
      score: r.score,
      moves: r.moves,
      time: r.time_spent,
      spatialAccuracy: r.ai_analytics?.spatialAccuracy || 75,
      attentionScore: r.ai_analytics?.attentionFocusScore || 80
    }));

    // Compute aggregated 5-axis Cognitive Profile & latest Board Friction Heat-Map
    const profiles = (rows || []).map(r => r.ai_analytics?.cognitiveProfile).filter(Boolean);
    const avgAxis = (key, fallback) =>
      profiles.length > 0
        ? Math.round(profiles.reduce((s, p) => s + (p[key] ?? fallback), 0) / profiles.length)
        : fallback;

    const cognitiveProfile = {
      spatialAccuracy: avgAxis('spatialAccuracy', 75),
      recallSpeed: avgAxis('recallSpeed', 72),
      retention: avgAxis('retention', 78),
      attentionFocus: avgAxis('attentionFocus', 80),
      stressResilience: avgAxis('stressResilience', 74)
    };

    const latestSessionWithAnalytics = (rows || []).find(r => r.ai_analytics?.calibration);
    const calibration = latestSessionWithAnalytics?.ai_analytics?.calibration || null;
    const latestFrictionMap = (rows || []).find(r => r.ai_analytics?.frictionMap && Object.keys(r.ai_analytics.frictionMap).length > 0)?.ai_analytics?.frictionMap || {};

    const unlockedAchievements = req.user.achievementsUnlocked.map(un => {
      const match = achievementsList.find(a => a.id === un.achievementId);
      return {
        ...match,
        unlockedAt: un.unlockedAt
      };
    });

    res.json({
      success: true,
      summaryStats: req.user.stats,
      unlockedAchievements,
      allAchievements: achievementsList,
      cognitiveTrend,
      cognitiveProfile,
      calibration,
      latestFrictionMap,
      streak: req.user.dailyStreak
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get unified leaderboards filtered by difficulty
// @route   GET /api/game/leaderboard
// @access  Public
export const getLeaderboard = async (req, res) => {
  const { difficulty } = req.query;
  const diffFilter = difficulty || 'medium';

  try {
    const { data: rows, error } = await supabase
      .from('scores')
      .select('*')
      .eq('difficulty', diffFilter)
      .order('score', { ascending: false })
      .order('time_spent', { ascending: true })
      .limit(10);
    if (error) throw new Error(error.message);

    const list = (rows || []).map(r => ({
      _id: r.id,
      userId: r.user_id,
      username: r.username,
      score: r.score,
      difficulty: r.difficulty,
      timeSpent: r.time_spent,
      moves: r.moves,
      createdAt: r.created_at
    }));

    res.json({
      success: true,
      difficulty: diffFilter,
      leaderboard: list
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
