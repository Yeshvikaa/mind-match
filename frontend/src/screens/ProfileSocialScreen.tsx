import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useOdyssey } from '../context/OdysseyContext';
import { API_BASE } from '../config';
import { COLORS, CONTENT_MAX_WIDTH, RADIUS, TYPE } from '../theme';
import { soundEngine } from '../utils/soundEngine';

const ProfileSocialScreen: React.FC = () => {
  const { user, isAdmin, authHeaders, addToast, logout } = useAuth();
  const { odysseyState, neuralShards, updateSettings } = useOdyssey();
  const navigation = useNavigation<any>();

  const [tab, setTab] = useState<'profile' | 'clans' | 'friends' | 'ranks'>('profile');
  const [clans, setClans] = useState<any[]>([]);
  const [myClanId, setMyClanId] = useState<string | null>(null);
  const [clanName, setClanName] = useState('');
  const [clanTag, setClanTag] = useState('');
  const [friends, setFriends] = useState<any[]>([]);
  const [searchQ, setSearchQ] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [leaders, setLeaders] = useState<any[]>([]);
  const [muted, setMuted] = useState(soundEngine.isMuted());

  const loadSocial = useCallback(async () => {
    try {
      const [clRes, frRes, lbRes] = await Promise.all([
        axios.get(`${API_BASE}/social/clans`, authHeaders()),
        axios.get(`${API_BASE}/social/friends`, authHeaders()),
        axios.get(`${API_BASE}/game/leaderboard?difficulty=medium`, authHeaders()),
      ]);
      if (clRes.data.success) {
        setClans(clRes.data.clans || []);
        setMyClanId(clRes.data.myClanId || null);
      }
      if (frRes.data.success) setFriends(frRes.data.friends || []);
      if (lbRes.data.success) setLeaders(lbRes.data.leaderboard || []);
    } catch {
      // ignore
    }
  }, [authHeaders]);

  useEffect(() => {
    loadSocial();
  }, [loadSocial]);

  const handleCreateClan = async () => {
    if (!clanName.trim() || !clanTag.trim()) return;
    try {
      const { data } = await axios.post(`${API_BASE}/social/clans`, { name: clanName, tag: clanTag }, authHeaders());
      if (data.success) {
        addToast('Clan created', 'success');
        setClanName('');
        setClanTag('');
        loadSocial();
      }
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Could not create clan', 'error');
    }
  };

  const handleJoinClan = async (clanId: string) => {
    try {
      const { data } = await axios.post(`${API_BASE}/social/clans/join`, { clanId }, authHeaders());
      if (data.success) {
        addToast(data.message, 'success');
        loadSocial();
      }
    } catch {
      addToast('Failed to join clan', 'error');
    }
  };

  const handleSearch = async () => {
    if (!searchQ.trim()) return;
    try {
      const { data } = await axios.get(`${API_BASE}/social/search?q=${encodeURIComponent(searchQ)}`, authHeaders());
      if (data.success) setSearchResults(data.players || []);
    } catch {
      // ignore
    }
  };

  const handleAddFriend = async (p: any) => {
    try {
      const { data } = await axios.post(
        `${API_BASE}/social/friends/add`,
        { friendId: p._id, username: p.username, points: p.points },
        authHeaders(),
      );
      if (data.success) {
        addToast(`Added ${p.username}`, 'success');
        loadSocial();
      }
    } catch {
      // ignore
    }
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.scroll}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={TYPE.micro}>PROFILE · CLANS · FRIENDS · RANKINGS</Text>
          <Text style={styles.title}>{user?.username || 'Player'}</Text>
        </View>

        <View style={styles.tabs}>
          {([
            { id: 'profile', label: 'PROFILE' },
            { id: 'clans', label: 'CLANS' },
            { id: 'friends', label: 'FRIENDS' },
            { id: 'ranks', label: 'RANKS' },
          ] as const).map(t => (
            <TouchableOpacity
              key={t.id}
              style={[styles.tab, tab === t.id && styles.tabActive]}
              onPress={() => setTab(t.id)}>
              <Text style={[styles.tabText, tab === t.id && styles.tabTextActive]}>{t.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {tab === 'profile' && (
          <View style={styles.stack}>
            <View style={styles.panel}>
              <Text style={TYPE.micro}>EXPLORER RECORD</Text>
              <Text style={styles.sub}>
                LEVEL {odysseyState?.level || 1} · {odysseyState?.active_title?.toUpperCase() || 'NEURAL INITIATE'} · {neuralShards} SHARDS
              </Text>
              <Text style={styles.sub}>
                RANKED: {odysseyState?.ranked_tier?.toUpperCase() || 'BRONZE'} ({odysseyState?.ranked_elo || 1000} ELO)
              </Text>
            </View>

            <View style={styles.panel}>
              <Text style={TYPE.micro}>AUDIO & ACCESSIBILITY</Text>
              <View style={styles.settingRow}>
                <Text style={styles.settingLabel}>Synthesized Audio SFX</Text>
                <TouchableOpacity
                  style={styles.toggleBtn}
                  onPress={() => {
                    const m = soundEngine.toggleMute();
                    setMuted(m);
                    updateSettings({ sfxVolume: m ? 0 : 1 });
                  }}>
                  <Text style={styles.toggleText}>{muted ? 'MUTED' : 'ENABLED'}</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.settingRow}>
                <Text style={styles.settingLabel}>Reduced Motion</Text>
                <TouchableOpacity
                  style={styles.toggleBtn}
                  onPress={() => updateSettings({ reducedMotion: !odysseyState?.settings?.reducedMotion })}>
                  <Text style={styles.toggleText}>
                    {odysseyState?.settings?.reducedMotion ? 'ON' : 'OFF'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {isAdmin && (
              <TouchableOpacity
                style={styles.adminBtn}
                onPress={() => navigation.navigate('AdminPanel')}>
                <Text style={styles.adminText}>OPEN ADMIN COMMAND CENTER →</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
              <Text style={styles.logoutText}>TERMINATE SESSION (LOGOUT)</Text>
            </TouchableOpacity>
          </View>
        )}

        {tab === 'clans' && (
          <View style={styles.stack}>
            <View style={styles.panel}>
              <Text style={TYPE.micro}>ESTABLISH CLAN</Text>
              <View style={styles.rowGap}>
                <TextInput
                  style={[styles.input, styles.flex1]}
                  placeholder="Clan Name"
                  placeholderTextColor={COLORS.textMuted}
                  value={clanName}
                  onChangeText={setClanName}
                />
                <TextInput
                  style={[styles.input, { width: 84 }]}
                  placeholder="TAG"
                  placeholderTextColor={COLORS.textMuted}
                  value={clanTag}
                  onChangeText={t => setClanTag(t.toUpperCase())}
                  maxLength={5}
                />
              </View>
              <TouchableOpacity style={styles.primaryBtn} onPress={handleCreateClan}>
                <Text style={styles.btnTextDark}>CREATE CLAN</Text>
              </TouchableOpacity>
            </View>

            <Text style={TYPE.micro}>CLAN HEADQUARTERS</Text>
            {clans.map(c => (
              <View key={c.id} style={styles.listRow}>
                <View style={styles.flex1}>
                  <Text style={styles.username}>[{c.tag}] {c.name}</Text>
                  <Text style={styles.sub}>{c.description || 'Competitive Neural Squad'} · {c.total_points} PTS</Text>
                </View>
                {myClanId === c.id ? (
                  <Text style={styles.joinedTag}>JOINED</Text>
                ) : (
                  <TouchableOpacity style={styles.actionBtn} onPress={() => handleJoinClan(c.id)}>
                    <Text style={styles.actionTextDark}>JOIN</Text>
                  </TouchableOpacity>
                )}
              </View>
            ))}
          </View>
        )}

        {tab === 'friends' && (
          <View style={styles.stack}>
            <View style={styles.rowGap}>
              <TextInput
                style={[styles.input, styles.flex1]}
                placeholder="Search explorer callsign…"
                placeholderTextColor={COLORS.textMuted}
                value={searchQ}
                onChangeText={setSearchQ}
                onSubmitEditing={handleSearch}
              />
              <TouchableOpacity style={styles.actionBtn} onPress={handleSearch}>
                <Text style={styles.actionTextDark}>SEARCH</Text>
              </TouchableOpacity>
            </View>

            {searchResults.map(p => (
              <View key={p._id} style={styles.listRow}>
                <View style={styles.flex1}>
                  <Text style={styles.username}>{p.username}</Text>
                  <Text style={styles.sub}>{p.points} PTS</Text>
                </View>
                <TouchableOpacity style={styles.actionBtn} onPress={() => handleAddFriend(p)}>
                  <Text style={styles.actionTextDark}>ADD</Text>
                </TouchableOpacity>
              </View>
            ))}

            <Text style={TYPE.micro}>ALLIED EXPLORERS ({friends.length})</Text>
            {friends.length === 0 ? (
              <View style={styles.panel}>
                <Text style={styles.sub}>No friends linked yet. Search callsigns above.</Text>
              </View>
            ) : (
              friends.map(f => (
                <View key={f._id} style={styles.listRow}>
                  <View style={styles.flex1}>
                    <Text style={styles.username}>{f.username}</Text>
                    <Text style={styles.sub}>{f.points} PTS</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={() => navigation.navigate('CyberArena')}>
                    <Text style={styles.actionTextDark}>DUEL</Text>
                  </TouchableOpacity>
                </View>
              ))
            )}
          </View>
        )}

        {tab === 'ranks' && (
          <View style={styles.stack}>
            <Text style={TYPE.micro}>GLOBAL LEADERBOARD // MEDIUM</Text>
            {leaders.map((l, i) => (
              <View key={l._id} style={styles.listRow}>
                <Text style={styles.rankBadge}>{String(i + 1).padStart(2, '0')}</Text>
                <View style={styles.flex1}>
                  <Text style={styles.username}>{l.username}</Text>
                  <Text style={styles.sub}>{l.timeSpent}s · {l.moves} moves</Text>
                </View>
                <Text style={styles.points}>{l.score} PTS</Text>
              </View>
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 48 },
  container: {
    width: '100%',
    maxWidth: CONTENT_MAX_WIDTH,
    alignSelf: 'center',
    gap: 16,
    backgroundColor: COLORS.glass,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    borderRadius: RADIUS.xl,
    padding: 20,
    ...(Platform.OS === 'web'
      ? ({
          backdropFilter: 'blur(20px) saturate(1.25)',
          WebkitBackdropFilter: 'blur(20px) saturate(1.25)',
          boxShadow:
            'inset 0 1px 0 rgba(255,255,255,0.28), 0 24px 60px -24px rgba(30,28,20,0.45)',
        } as any)
      : {}),
  },
  flex1: { flex: 1 },
  header: { borderBottomWidth: 1, borderBottomColor: COLORS.border, paddingBottom: 14 },
  title: { fontSize: 28, fontWeight: '900', color: COLORS.textPrimary, letterSpacing: -0.6, marginTop: 2 },
  tabs: { flexDirection: 'row', borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.xs },
  tab: { flex: 1, paddingVertical: 11, alignItems: 'center', borderRightWidth: 1, borderRightColor: COLORS.border },
  tabActive: { backgroundColor: COLORS.primary },
  tabText: { ...TYPE.mono, color: COLORS.textSecondary, fontWeight: '800', fontSize: 11 },
  tabTextActive: { color: '#FFFFFF' },
  stack: { gap: 12 },
  panel: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    padding: 16,
    gap: 10,
  },
  username: { color: COLORS.textPrimary, fontSize: 15, fontWeight: '800' },
  sub: { ...TYPE.mono, color: COLORS.textSecondary, fontSize: 11, marginTop: 2 },
  settingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  settingLabel: { color: COLORS.textPrimary, fontSize: 13, fontWeight: '600' },
  toggleBtn: {
    borderWidth: 1,
    borderColor: COLORS.borderHighlight,
    borderRadius: RADIUS.xs,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  toggleText: { ...TYPE.mono, color: COLORS.cyan, fontWeight: '800', fontSize: 11 },
  adminBtn: {
    borderWidth: 1,
    borderColor: COLORS.volt,
    borderRadius: RADIUS.xs,
    paddingVertical: 14,
    alignItems: 'center',
  },
  adminText: { ...TYPE.mono, color: COLORS.volt, fontWeight: '800', fontSize: 12 },
  logoutBtn: {
    borderWidth: 1,
    borderColor: COLORS.danger,
    borderRadius: RADIUS.xs,
    paddingVertical: 14,
    alignItems: 'center',
  },
  logoutText: { ...TYPE.mono, color: COLORS.danger, fontWeight: '800', fontSize: 12 },
  rowGap: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.xs,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: COLORS.textPrimary,
  },
  primaryBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.xs,
    paddingVertical: 13,
    alignItems: 'center',
  },
  btnTextDark: { ...TYPE.mono, color: '#FFFFFF', fontWeight: '900', fontSize: 11 },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.xs,
    padding: 14,
  },
  actionBtn: {
    backgroundColor: COLORS.cyan,
    borderRadius: RADIUS.xs,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  actionTextDark: { ...TYPE.mono, color: '#FFFFFF', fontWeight: '900', fontSize: 11 },
  joinedTag: { ...TYPE.mono, color: COLORS.success, fontWeight: '800', fontSize: 11 },
  rankBadge: { ...TYPE.mono, color: COLORS.volt, fontWeight: '900', fontSize: 14, width: 32 },
  points: { ...TYPE.mono, color: COLORS.cyan, fontWeight: '800', fontSize: 13 },
});

export default ProfileSocialScreen;
