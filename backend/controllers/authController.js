import bcrypt from 'bcryptjs';
import { generateToken } from '../middleware/authMiddleware.js';
import { supabase, mapSupabaseUser } from '../config/db.js';

const sanitizeUser = (user) => ({
  _id: user._id,
  username: user.username,
  email: user.email,
  isGuest: user.isGuest,
  avatarSeed: user.avatarSeed,
  theme: user.theme,
  cardTheme: user.cardTheme,
  soundEnabled: user.soundEnabled,
  role: user.role,
  stats: user.stats,
  achievementsUnlocked: user.achievementsUnlocked,
  dailyStreak: user.dailyStreak,
  createdAt: user.createdAt
});

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
export const register = async (req, res) => {
  const { username, email, password } = req.body;

  if (!username || !email || !password) {
    return res.status(400).json({ success: false, message: 'Please provide all details' });
  }

  try {
    const normalizedEmail = email.trim().toLowerCase();
    const { data: existing } = await supabase
      .from('users')
      .select('id')
      .or(`email.eq.${normalizedEmail},username.eq.${username}`)
      .limit(1);

    if (existing && existing.length > 0) {
      return res.status(400).json({ success: false, message: 'Username or email already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const { data: row, error } = await supabase
      .from('users')
      .insert({
        username,
        email: normalizedEmail,
        password: hashedPassword,
        is_guest: false,
        avatar_seed: 'avatar-' + Math.floor(Math.random() * 8 + 1),
        daily_streak: { count: 1, lastActive: new Date().toISOString() }
      })
      .select('*')
      .single();

    if (error) throw new Error(error.message);

    const user = mapSupabaseUser(row);
    res.status(201).json({
      success: true,
      token: generateToken(user._id),
      user: sanitizeUser(user)
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Auth user & get token
// @route   POST /api/auth/login
// @access  Public
export const login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Please enter email and password' });
  }

  try {
    const normalizedEmail = email.trim().toLowerCase();
    const { data: row } = await supabase
      .from('users')
      .select('*')
      .eq('email', normalizedEmail)
      .single();

    if (row && row.password && (await bcrypt.compare(password, row.password))) {
      const user = mapSupabaseUser(row);
      return res.json({
        success: true,
        token: generateToken(user._id),
        user: sanitizeUser(user)
      });
    }

    res.status(401).json({ success: false, message: 'Invalid credentials' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/profile
// @access  Private
export const getProfile = async (req, res) => {
  res.json({
    success: true,
    user: sanitizeUser(req.user)
  });
};

// @desc    Update user customizations & settings
// @route   PUT /api/auth/profile
// @access  Private
export const updateProfile = async (req, res) => {
  const { theme, cardTheme, soundEnabled, avatarSeed } = req.body;

  try {
    const updates = {};
    if (theme) updates.theme = theme;
    if (cardTheme) updates.card_theme = cardTheme;
    if (soundEnabled !== undefined) updates.sound_enabled = soundEnabled;
    if (avatarSeed) updates.avatar_seed = avatarSeed;

    const { data: row, error } = await supabase
      .from('users')
      .update(updates)
      .eq('id', req.user._id)
      .select('*')
      .single();

    if (error || !row) {
      return res.status(404).json({ success: false, message: 'User profile not found' });
    }

    res.json({
      success: true,
      user: sanitizeUser(mapSupabaseUser(row))
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Reset password by verifying email + username
// @route   POST /api/auth/forgot-password
// @access  Public
export const forgotPassword = async (req, res) => {
  const { email, username, newPassword } = req.body;

  if (!email || !username || !newPassword) {
    return res.status(400).json({
      success: false,
      message: 'Please provide email, username, and new password'
    });
  }

  if (String(newPassword).length < 6) {
    return res.status(400).json({
      success: false,
      message: 'New password must be at least 6 characters'
    });
  }

  try {
    const normalizedEmail = email.trim().toLowerCase();
    const trimmedUser = username.trim();

    const { data: row } = await supabase
      .from('users')
      .select('id, username, email, is_guest')
      .eq('email', normalizedEmail)
      .eq('username', trimmedUser)
      .single();

    if (!row || row.is_guest) {
      return res.status(404).json({
        success: false,
        message: 'No account found matching that email and username'
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    const { error } = await supabase
      .from('users')
      .update({ password: hashedPassword })
      .eq('id', row.id);

    if (error) throw new Error(error.message);

    res.json({
      success: true,
      message: 'Password updated! You can now sign in.'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
