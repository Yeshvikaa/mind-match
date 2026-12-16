import { supabase, hasOdysseyTables, worldEventsFallback, auditLogsFallback } from '../config/db.js';

// @desc    Get dashboard metrics & cognitive aggregate analytics
// @route   GET /api/admin/overview
// @access  Private/Admin
export const getAdminOverview = async (req, res) => {
  try {
    let avgAccuracy = 75;
    let avgRecall = 1200;

    const [{ count: usersCount }, { count: guestsCount }, { data: sessions }] = await Promise.all([
      supabase.from('users').select('*', { count: 'exact', head: true }).eq('is_guest', false),
      supabase.from('users').select('*', { count: 'exact', head: true }).eq('is_guest', true),
      supabase.from('game_sessions').select('ai_analytics')
    ]);

    const totalUsers = usersCount || 0;
    const totalGuests = guestsCount || 0;
    const totalGames = sessions?.length || 0;

    const withAnalytics = (sessions || []).filter(s => s.ai_analytics && s.ai_analytics.spatialAccuracy !== undefined);
    if (withAnalytics.length > 0) {
      const sumAccuracy = withAnalytics.reduce((sum, s) => sum + s.ai_analytics.spatialAccuracy, 0);
      const sumDelay = withAnalytics.reduce((sum, s) => sum + (s.ai_analytics.averageRecallDelay || 1200), 0);
      avgAccuracy = Math.round(sumAccuracy / withAnalytics.length);
      avgRecall = Math.round(sumDelay / withAnalytics.length);
    }

    res.json({
      success: true,
      metrics: {
        totalUsers,
        totalGuests,
        totalGames,
        avgAccuracy,
        avgRecall
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all users and stats
// @route   GET /api/admin/users
// @access  Private/Admin
export const getAllUsers = async (req, res) => {
  try {
    const { data: rows, error } = await supabase
      .from('users')
      .select('id, username, email, is_guest, role, stats, created_at')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);

    const list = (rows || []).map(u => ({
      _id: u.id,
      username: u.username,
      email: u.email,
      isGuest: u.is_guest,
      role: u.role,
      gamesPlayed: u.stats?.gamesPlayed || 0,
      points: u.stats?.points || 0,
      createdAt: u.created_at
    }));

    res.json({
      success: true,
      users: list
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Publish a new custom challenge
// @route   POST /api/admin/challenges
// @access  Private/Admin
export const publishChallenge = async (req, res) => {
  const { title, description, difficulty, targetTime, targetMoves, pointsReward } = req.body;

  if (!title || !description || !difficulty || !targetTime || !targetMoves) {
    return res.status(400).json({ success: false, message: 'Please enter all challenge parameters' });
  }

  try {
    const expiryDate = new Date();
    expiryDate.setHours(23, 59, 59, 999);

    const { data: row, error } = await supabase
      .from('challenges')
      .insert({
        title,
        description,
        difficulty,
        target_time: parseInt(targetTime),
        target_moves: parseInt(targetMoves),
        points_reward: parseInt(pointsReward) || 100,
        is_active: true,
        expiry_date: expiryDate.toISOString()
      })
      .select('*')
      .single();
    if (error) throw new Error(error.message);

    res.status(201).json({
      success: true,
      message: 'Challenge published successfully!',
      challenge: {
        _id: row.id,
        title: row.title,
        description: row.description,
        difficulty: row.difficulty,
        targetTime: row.target_time,
        targetMoves: row.target_moves,
        pointsReward: row.points_reward,
        isActive: row.is_active,
        expiryDate: row.expiry_date,
        createdAt: row.created_at
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete a user
// @route   DELETE /api/admin/users/:id
// @access  Private/Admin
export const deleteUser = async (req, res) => {
  const { id } = req.params;

  try {
    const { error } = await supabase.from('users').delete().eq('id', id);
    if (error) throw new Error(error.message);

    res.json({ success: true, message: 'User account purged successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get world events
// @route   GET /api/admin/events
// @access  Private/Admin
export const getWorldEvents = async (req, res) => {
  try {
    if (hasOdysseyTables) {
      const { data } = await supabase.from('world_events').select('*').order('created_at', { ascending: false }).limit(20);
      return res.json({ success: true, events: data || [] });
    }
    res.json({ success: true, events: worldEventsFallback });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Publish a new dynamic world event
// @route   POST /api/admin/events
// @access  Private/Admin
export const publishWorldEvent = async (req, res) => {
  const { eventType, title, description, rewardMultiplier = 1.5, durationHours = 48 } = req.body;
  if (!eventType || !title || !description) {
    return res.status(400).json({ success: false, message: 'Missing event parameters' });
  }

  try {
    const endsAt = new Date(Date.now() + Number(durationHours) * 3600 * 1000).toISOString();
    if (hasOdysseyTables) {
      const { data, error } = await supabase
        .from('world_events')
        .insert({
          event_type: eventType,
          title,
          description,
          reward_multiplier: Number(rewardMultiplier) || 1.5,
          is_active: true,
          ends_at: endsAt
        })
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      await supabase.from('audit_logs').insert({ actor_id: req.user._id, action: 'PUBLISH_WORLD_EVENT', details: { eventType, title } });
      return res.status(201).json({ success: true, event: data });
    }

    const evt = {
      id: `evt_${Date.now()}`,
      event_type: eventType,
      title,
      description,
      reward_multiplier: Number(rewardMultiplier) || 1.5,
      is_active: true,
      starts_at: new Date().toISOString(),
      ends_at: endsAt
    };
    worldEventsFallback.unshift(evt);
    auditLogsFallback.unshift({ id: `aud_${Date.now()}`, actor_id: req.user._id, action: 'PUBLISH_WORLD_EVENT', details: { eventType, title }, created_at: new Date().toISOString() });
    res.status(201).json({ success: true, event: evt });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get system health and audit logs
// @route   GET /api/admin/telemetry
// @access  Private/Admin
export const getAdminTelemetry = async (req, res) => {
  try {
    let logs = auditLogsFallback.slice(0, 20);
    if (hasOdysseyTables) {
      const { data } = await supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(20);
      if (data) logs = data;
    }

    res.json({
      success: true,
      health: {
        status: 'NOMINAL',
        uptimeSec: Math.round(process.uptime()),
        memoryMb: Math.round(process.memoryUsage().rss / 1024 / 1024),
        odysseyMigrated: hasOdysseyTables
      },
      auditLogs: logs
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
