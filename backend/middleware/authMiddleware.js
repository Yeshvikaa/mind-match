import jwt from 'jsonwebtoken';
import { supabase, mapSupabaseUser } from '../config/db.js';

const JWT_SECRET = process.env.JWT_SECRET || 'mind_match_secret_super_key_123!';

export const generateToken = (userId) => {
  return jwt.sign({ id: userId }, JWT_SECRET, { expiresIn: '30d' });
};

export const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, JWT_SECRET);

      const { data: row, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', decoded.id)
        .single();

      if (error || !row) {
        return res.status(401).json({ success: false, message: 'Not authorized, user not found' });
      }

      req.user = mapSupabaseUser(row);
      return next();
    } catch (error) {
      console.error('Auth check error:', error.message);
      return res.status(401).json({ success: false, message: 'Not authorized, token failed' });
    }
  }

  return res.status(401).json({ success: false, message: 'Not authorized, no token provided' });
};

export const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({ success: false, message: 'Access denied: Admin credentials required' });
  }
};
