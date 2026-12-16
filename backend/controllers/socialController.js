import { supabase, hasOdysseyTables, clansFallback, friendsFallback } from '../config/db.js';

export const getClans = async (req, res) => {
  try {
    if (hasOdysseyTables) {
      const { data: clans, error } = await supabase
        .from('clans')
        .select('*')
        .order('total_points', { ascending: false })
        .limit(20);
      if (error) throw new Error(error.message);

      const { data: myMember } = await supabase
        .from('clan_members')
        .select('clan_id, role')
        .eq('user_id', req.user._id)
        .single();

      return res.json({
        success: true,
        clans: clans || [],
        myClanId: myMember?.clan_id || null
      });
    }

    const myClan = clansFallback.find(c => c.members.includes(req.user._id));
    res.json({
      success: true,
      clans: clansFallback,
      myClanId: myClan?.id || null
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createClan = async (req, res) => {
  const { name, tag, description = '' } = req.body;
  if (!name || !tag) {
    return res.status(400).json({ success: false, message: 'Clan name and tag required' });
  }

  try {
    const cleanTag = tag.trim().toUpperCase().slice(0, 5);
    if (hasOdysseyTables) {
      const { data: clan, error } = await supabase
        .from('clans')
        .insert({
          name: name.trim(),
          tag: cleanTag,
          description: description.trim(),
          leader_id: req.user._id,
          total_points: req.user.stats?.points || 0
        })
        .select('*')
        .single();
      if (error) throw new Error(error.message);

      await supabase.from('clan_members').upsert({
        clan_id: clan.id,
        user_id: req.user._id,
        role: 'leader'
      }, { onConflict: 'user_id' });

      return res.status(201).json({ success: true, clan });
    }

    const newClan = {
      id: `clan_${Date.now()}`,
      name: name.trim(),
      tag: cleanTag,
      description: description.trim(),
      total_points: req.user.stats?.points || 0,
      members: [req.user._id]
    };
    clansFallback.forEach(c => {
      c.members = c.members.filter(id => id !== req.user._id);
    });
    clansFallback.unshift(newClan);
    res.status(201).json({ success: true, clan: newClan });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const joinClan = async (req, res) => {
  const { clanId } = req.body;
  if (!clanId) return res.status(400).json({ success: false, message: 'clanId required' });

  try {
    if (hasOdysseyTables) {
      await supabase.from('clan_members').upsert({
        clan_id: clanId,
        user_id: req.user._id,
        role: 'member'
      }, { onConflict: 'user_id' });
      return res.json({ success: true, message: 'Joined clan!' });
    }

    const target = clansFallback.find(c => c.id === clanId);
    if (!target) return res.status(404).json({ success: false, message: 'Clan not found' });
    clansFallback.forEach(c => {
      c.members = c.members.filter(id => id !== req.user._id);
    });
    target.members.push(req.user._id);
    res.json({ success: true, message: `Joined ${target.name}!` });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getFriends = async (req, res) => {
  try {
    if (hasOdysseyTables) {
      const { data: rows } = await supabase
        .from('friendships')
        .select('friend_id, status')
        .eq('user_id', req.user._id);

      const friendIds = (rows || []).map(r => r.friend_id);
      let friends = [];
      if (friendIds.length > 0) {
        const { data: users } = await supabase
          .from('users')
          .select('id, username, avatar_seed, stats')
          .in('id', friendIds);
        friends = (users || []).map(u => ({
          _id: u.id,
          username: u.username,
          points: u.stats?.points || 0,
          online: true
        }));
      }
      return res.json({ success: true, friends });
    }

    const list = friendsFallback.get(req.user._id) || [];
    res.json({ success: true, friends: list });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const searchPlayers = async (req, res) => {
  const q = (req.query.q || '').trim();
  if (!q) return res.json({ success: true, players: [] });

  try {
    const { data: users } = await supabase
      .from('users')
      .select('id, username, stats')
      .ilike('username', `%${q}%`)
      .neq('id', req.user._id)
      .limit(10);

    res.json({
      success: true,
      players: (users || []).map(u => ({
        _id: u.id,
        username: u.username,
        points: u.stats?.points || 0
      }))
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const addFriend = async (req, res) => {
  const { friendId, username, points = 0 } = req.body;
  if (!friendId) return res.status(400).json({ success: false, message: 'friendId required' });

  try {
    if (hasOdysseyTables) {
      await supabase.from('friendships').upsert({
        user_id: req.user._id,
        friend_id: friendId,
        status: 'accepted'
      }, { onConflict: 'user_id,friend_id' });
      return res.json({ success: true, message: 'Friend added!' });
    }

    const list = friendsFallback.get(req.user._id) || [];
    if (!list.some(f => f._id === friendId)) {
      list.push({ _id: friendId, username: username || 'Explorer', points, online: true });
      friendsFallback.set(req.user._id, list);
    }
    res.json({ success: true, message: 'Friend added!' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
