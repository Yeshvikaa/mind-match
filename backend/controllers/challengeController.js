import { supabase, mapSupabaseUser } from '../config/db.js';

const mapSupabaseChallenge = (row) => ({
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
});

const updateStreak = (user) => {
  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (user.dailyStreak.lastActive) {
    const last = new Date(user.dailyStreak.lastActive);
    const lastMidnight = new Date(last.getFullYear(), last.getMonth(), last.getDate());
    const diffDays = Math.round((todayMidnight - lastMidnight) / (1000 * 60 * 60 * 24));
    if (diffDays === 1) {
      user.dailyStreak.count += 1;
    } else if (diffDays > 1) {
      user.dailyStreak.count = 1;
    } else if (!user.dailyStreak.count) {
      user.dailyStreak.count = 1;
    }
  } else {
    user.dailyStreak.count = 1;
  }
  user.dailyStreak.lastActive = now.toISOString();
};

// @desc    Get active daily challenges
// @route   GET /api/challenges
// @access  Private
export const getActiveChallenges = async (req, res) => {
  try {
    const { data: rows, error } = await supabase
      .from('challenges')
      .select('*')
      .eq('is_active', true)
      .gt('expiry_date', new Date().toISOString())
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);

    res.json({
      success: true,
      challenges: (rows || []).map(mapSupabaseChallenge)
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Validate and submit a challenge completion
// @route   POST /api/challenges/:id/complete
// @access  Private
export const submitChallengeCompletion = async (req, res) => {
  const { id } = req.params;
  const { timeSpent, moves } = req.body;

  if (timeSpent === undefined || moves === undefined) {
    return res.status(400).json({ success: false, message: 'Please specify time spent and moves' });
  }

  try {
    const { data: row } = await supabase
      .from('challenges')
      .select('*')
      .eq('id', id)
      .single();

    if (!row) {
      return res.status(404).json({ success: false, message: 'Daily challenge not found or expired' });
    }

    const challenge = mapSupabaseChallenge(row);
    const isCompleted = timeSpent <= challenge.targetTime && moves <= challenge.targetMoves;

    if (!isCompleted) {
      return res.json({
        success: false,
        message: `Challenge requirements not met! Target Time: <= ${challenge.targetTime}s (You: ${timeSpent}s), Target Moves: <= ${challenge.targetMoves} (You: ${moves})`,
        requirements: {
          targetTime: challenge.targetTime,
          targetMoves: challenge.targetMoves,
          playerTime: timeSpent,
          playerMoves: moves
        }
      });
    }

    let updatedPoints = 0;
    let newStreak = 1;

    const { data: userRow } = await supabase
      .from('users')
      .select('*')
      .eq('id', req.user._id)
      .single();

    if (userRow) {
      const user = mapSupabaseUser(userRow);
      user.stats.points += challenge.pointsReward;
      updateStreak(user);

      const { error } = await supabase
        .from('users')
        .update({
          stats: user.stats,
          daily_streak: user.dailyStreak
        })
        .eq('id', req.user._id);
      if (error) throw new Error(error.message);

      updatedPoints = user.stats.points;
      newStreak = user.dailyStreak.count;
    }

    res.json({
      success: true,
      message: `🎉 Challenge completed! Awarded +${challenge.pointsReward} bonus points!`,
      reward: challenge.pointsReward,
      currentPoints: updatedPoints,
      streak: newStreak
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
