import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import axios from 'axios';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import { API_BASE } from '../config';
import MonolithPanel from '../components/MonolithPanel';
import { COLORS, CONTENT_MAX_WIDTH, RADIUS, TYPE } from '../theme';
import { Difficulty } from '../hooks/useGame';

const AdminScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { authHeaders, addToast } = useAuth();
  const [tab, setTab] = useState<'overview' | 'users' | 'events' | 'telemetry' | 'lab'>('overview');
  const [metrics, setMetrics] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [telemetry, setTelemetry] = useState<any>(null);
  const [labGames, setLabGames] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [eventType, setEventType] = useState('DOUBLE_SHARD_WEEKEND');
  const [eventTitle, setEventTitle] = useState('');
  const [eventDesc, setEventDesc] = useState('');

  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [diff, setDiff] = useState<Difficulty>('medium');
  const [targetTime, setTargetTime] = useState('45');
  const [targetMoves, setTargetMoves] = useState('25');
  const [reward, setReward] = useState('150');
  const [publishing, setPublishing] = useState(false);

  const fetchAll = useCallback(async () => {
    try {
      const [ov, us, ev, tel, lab] = await Promise.allSettled([
        axios.get(`${API_BASE}/admin/overview`, authHeaders()),
        axios.get(`${API_BASE}/admin/users`, authHeaders()),
        axios.get(`${API_BASE}/admin/events`, authHeaders()),
        axios.get(`${API_BASE}/admin/telemetry`, authHeaders()),
        axios.get(`${API_BASE}/odyssey/lab/catalog`, authHeaders()),
      ]);
      if (ov.status === 'fulfilled' && ov.value.data.success) {
        setMetrics(ov.value.data.metrics);
      }
      if (us.status === 'fulfilled' && us.value.data.success) {
        setUsers(us.value.data.users || []);
      }
      if (ev.status === 'fulfilled' && ev.value.data.success) {
        setEvents(ev.value.data.events || []);
      }
      if (tel.status === 'fulfilled' && tel.value.data.success) {
        setTelemetry(tel.value.data);
      }
      if (lab.status === 'fulfilled' && lab.value.data.success) {
        setLabGames(lab.value.data.games || []);
      }
    } catch {
      addToast('Failed to load admin data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [authHeaders, addToast]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handlePublish = async () => {
    if (!title || !desc) {
      addToast('Please enter title and description.', 'warning');
      return;
    }
    setPublishing(true);
    try {
      const { data } = await axios.post(
        `${API_BASE}/admin/challenges`,
        {
          title,
          description: desc,
          difficulty: diff,
          targetTime: parseInt(targetTime, 10) || 45,
          targetMoves: parseInt(targetMoves, 10) || 25,
          pointsReward: parseInt(reward, 10) || 150,
        },
        authHeaders(),
      );
      if (data.success) {
        addToast('Challenge published!', 'success');
        setTitle('');
        setDesc('');
      }
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to publish challenge.', 'error');
    } finally {
      setPublishing(false);
    }
  };

  const handleDeleteUser = (id: string, username: string) => {
    const performDelete = async () => {
      try {
        const { data } = await axios.delete(`${API_BASE}/admin/users/${id}`, authHeaders());
        if (data.success) {
          setUsers(prev => prev.filter(u => u._id !== id));
          addToast(`Purged ${username}`, 'success');
        }
      } catch {
        addToast('Failed to purge user.', 'error');
      }
    };

    if (Platform.OS === 'web') {
      if ((globalThis as any).confirm?.(`Delete "${username}" permanently?`)) {
        performDelete();
      }
      return;
    }

    Alert.alert('Purge User', `Delete "${username}" permanently?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Purge', style: 'destructive', onPress: performDelete },
    ]);
  };

  const handlePublishEvent = async () => {
    if (!eventTitle || !eventDesc) {
      addToast('Enter event title and description', 'warning');
      return;
    }
    try {
      const { data } = await axios.post(
        `${API_BASE}/admin/events`,
        { eventType, title: eventTitle, description: eventDesc, rewardMultiplier: 1.5, durationHours: 48 },
        authHeaders(),
      );
      if (data.success) {
        addToast('World Event launched!', 'success');
        setEventTitle('');
        setEventDesc('');
        fetchAll();
      }
    } catch {
      addToast('Failed to publish world event', 'error');
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.cyan} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.scroll}>
      <View style={styles.container}>
        <View style={styles.headerBlock}>
          <TouchableOpacity
            style={styles.backPill}
            onPress={() => navigation.goBack()}>
            <Text style={styles.backPillText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.kicker}>ADMINISTRATION · GAME & USER CONTROLS</Text>
          <Text style={styles.title}>Admin Console</Text>
        </View>

        {metrics && (
          <View style={styles.metricsRow}>
            <View style={styles.metricBox}>
              <Text style={styles.metricVal}>{metrics.totalUsers}</Text>
              <Text style={styles.metricLbl}>USERS</Text>
            </View>
            <View style={styles.metricBox}>
              <Text style={styles.metricVal}>{metrics.totalGuests}</Text>
              <Text style={styles.metricLbl}>GUESTS</Text>
            </View>
            <View style={styles.metricBox}>
              <Text style={styles.metricVal}>{metrics.totalGames}</Text>
              <Text style={styles.metricLbl}>SESSIONS</Text>
            </View>
            <View style={styles.metricBox}>
              <Text style={[styles.metricVal, { color: COLORS.volt }]}>{metrics.avgAccuracy}%</Text>
              <Text style={styles.metricLbl}>ACCURACY</Text>
            </View>
          </View>
        )}

        <View style={styles.tabs}>
          <TouchableOpacity style={[styles.tab, tab === 'overview' && styles.tabActive]} onPress={() => setTab('overview')}>
            <Text style={[styles.tabText, tab === 'overview' && styles.tabTextActive]}>01 CHALLENGES</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.tab, tab === 'users' && styles.tabActive]} onPress={() => setTab('users')}>
            <Text style={[styles.tabText, tab === 'users' && styles.tabTextActive]}>02 USERS ({users.length})</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.tab, tab === 'events' && styles.tabActive]} onPress={() => setTab('events')}>
            <Text style={[styles.tabText, tab === 'events' && styles.tabTextActive]}>03 EVENTS</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.tab, tab === 'telemetry' && styles.tabActive]} onPress={() => setTab('telemetry')}>
            <Text style={[styles.tabText, tab === 'telemetry' && styles.tabTextActive]}>04 TELEMETRY</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.tab, tab === 'lab' && styles.tabActive]} onPress={() => setTab('lab')}>
            <Text style={[styles.tabText, tab === 'lab' && styles.tabTextActive]}>05 BRAIN LAB</Text>
          </TouchableOpacity>
        </View>

        {tab === 'overview' && (
          <MonolithPanel style={styles.card}>
            <Text style={styles.sectionKicker}>DIRECTIVE DISPATCH // PUBLISH CHALLENGE</Text>
            <TextInput
              style={styles.input}
              placeholder="Challenge Title"
              placeholderTextColor={COLORS.textMuted}
              value={title}
              onChangeText={setTitle}
            />
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Description"
              placeholderTextColor={COLORS.textMuted}
              value={desc}
              onChangeText={setDesc}
              multiline
            />
            <View style={styles.diffRow}>
              {(['easy', 'medium', 'hard'] as Difficulty[]).map(d => (
                <TouchableOpacity
                  key={d}
                  style={[styles.diffBtn, diff === d && styles.diffActive]}
                  onPress={() => setDiff(d)}>
                  <Text style={[styles.diffText, diff === d && styles.diffTextActive]}>{d.toUpperCase()}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={styles.diffRow}>
              <TextInput
                style={[styles.input, styles.flex1]}
                value={targetTime}
                onChangeText={setTargetTime}
                keyboardType="numeric"
                placeholder="Time (s)"
                placeholderTextColor={COLORS.textMuted}
              />
              <TextInput
                style={[styles.input, styles.flex1]}
                value={targetMoves}
                onChangeText={setTargetMoves}
                keyboardType="numeric"
                placeholder="Moves"
                placeholderTextColor={COLORS.textMuted}
              />
              <TextInput
                style={[styles.input, styles.flex1]}
                value={reward}
                onChangeText={setReward}
                keyboardType="numeric"
                placeholder="Reward"
                placeholderTextColor={COLORS.textMuted}
              />
            </View>
            <TouchableOpacity style={styles.btnPrimary} onPress={handlePublish} disabled={publishing}>
              <Text style={styles.btnPrimaryText}>{publishing ? 'PUBLISHING…' : 'PUBLISH CHALLENGE →'}</Text>
            </TouchableOpacity>
          </MonolithPanel>
        )}

        {tab === 'users' && (
          <View style={styles.usersList}>
            {users.map(u => (
              <View key={u._id} style={styles.userRow}>
                <View style={styles.flex1}>
                  <Text style={styles.userName}>{u.username} · [{u.role.toUpperCase()}]</Text>
                  <Text style={styles.userMeta}>
                    {u.email || 'GUEST'} · SESSIONS {u.gamesPlayed || 0} · PTS {u.points || 0}
                  </Text>
                </View>
                {u.role !== 'admin' && (
                  <TouchableOpacity style={styles.purgeBtn} onPress={() => handleDeleteUser(u._id, u.username)}>
                    <Text style={styles.purgeText}>PURGE</Text>
                  </TouchableOpacity>
                )}
              </View>
            ))}
          </View>
        )}

        {tab === 'events' && (
          <View style={styles.usersList}>
            <MonolithPanel style={styles.card}>
              <Text style={styles.sectionKicker}>WORLD ANOMALY // LAUNCH EVENT</Text>
              <View style={styles.diffRow}>
                {['DOUBLE_SHARD_WEEKEND', 'NEURAL_STORM', 'MEMORY_ECLIPSE'].map(et => (
                  <TouchableOpacity
                    key={et}
                    style={[styles.diffBtn, eventType === et && styles.diffActive]}
                    onPress={() => setEventType(et)}>
                    <Text style={[styles.diffText, eventType === et && styles.diffTextActive]}>{et.split('_')[0]}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TextInput
                style={styles.input}
                placeholder="Event Title"
                placeholderTextColor={COLORS.textMuted}
                value={eventTitle}
                onChangeText={setEventTitle}
              />
              <TextInput
                style={styles.input}
                placeholder="Event Description"
                placeholderTextColor={COLORS.textMuted}
                value={eventDesc}
                onChangeText={setEventDesc}
              />
              <TouchableOpacity style={styles.btnPrimary} onPress={handlePublishEvent}>
                <Text style={styles.btnPrimaryText}>PUBLISH WORLD EVENT →</Text>
              </TouchableOpacity>
            </MonolithPanel>
            {events.map((ev, idx) => (
              <View key={ev.id || idx} style={styles.userRow}>
                <View style={styles.flex1}>
                  <Text style={styles.userName}>{ev.title}</Text>
                  <Text style={styles.userMeta}>{ev.event_type} · {ev.reward_multiplier}X REWARDS</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {tab === 'telemetry' && (
          <View style={styles.usersList}>
            <MonolithPanel style={styles.card}>
              <Text style={styles.sectionKicker}>SYSTEM TELEMETRY // NODE HEALTH</Text>
              <Text style={styles.userName}>STATUS: {telemetry?.health?.status || 'NOMINAL'}</Text>
              <Text style={styles.userMeta}>
                UPTIME {telemetry?.health?.uptimeSec || 0}S · MEM {telemetry?.health?.memoryMb || 0} MB · ODYSSEY {telemetry?.health?.odysseyMigrated ? 'MIGRATED' : 'FALLBACK'}
              </Text>
            </MonolithPanel>
            {(telemetry?.auditLogs || []).map((log: any, idx: number) => (
              <View key={log.id || idx} style={styles.userRow}>
                <View style={styles.flex1}>
                  <Text style={styles.userName}>{log.action}</Text>
                  <Text style={styles.userMeta}>{new Date(log.created_at).toLocaleString()}</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {tab === 'lab' && (
          <View style={styles.usersList}>
            {labGames.map(g => (
              <View key={g.id} style={styles.userRow}>
                <View style={styles.flex1}>
                  <Text style={styles.userName}>
                    {g.name} · [{g.category.toUpperCase()}]
                  </Text>
                  <Text style={styles.userMeta}>
                    {g.enabled ? 'ENABLED' : 'DISABLED'} · {g.rewardMultiplier || 1}x REWARDS
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.diffBtn}
                  onPress={async () => {
                    const nextMult = (g.rewardMultiplier || 1) >= 2 ? 1 : Number(((g.rewardMultiplier || 1) + 0.5).toFixed(1));
                    const { data } = await axios.post(
                      `${API_BASE}/admin/lab-config`,
                      { gameId: g.id, rewardMultiplier: nextMult },
                      authHeaders(),
                    );
                    if (data.success) {
                      setLabGames(data.games);
                      addToast(`${g.name} set to ${nextMult}x`, 'success');
                    }
                  }}>
                  <Text style={styles.diffText}>{g.rewardMultiplier || 1}x</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.purgeBtn, g.enabled && { borderColor: COLORS.primary, backgroundColor: 'rgba(0, 255, 163, 0.12)' }]}
                  onPress={async () => {
                    const { data } = await axios.post(
                      `${API_BASE}/admin/lab-config`,
                      { gameId: g.id, enabled: !g.enabled },
                      authHeaders(),
                    );
                    if (data.success) {
                      setLabGames(data.games);
                      addToast(`${g.name} ${!g.enabled ? 'enabled' : 'disabled'}`, 'info');
                    }
                  }}>
                  <Text style={[styles.purgeText, g.enabled && { color: COLORS.primary }]}>
                    {g.enabled ? 'ACTIVE' : 'OFF'}
                  </Text>
                </TouchableOpacity>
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
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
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
  headerBlock: { gap: 4, borderBottomWidth: 1, borderBottomColor: COLORS.border, paddingBottom: 14 },
  backPill: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 14,
    paddingVertical: 7,
    marginBottom: 6,
  },
  backPillText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  kicker: { ...TYPE.micro, color: COLORS.primary },
  title: { ...TYPE.heading, color: COLORS.textPrimary, fontSize: 24 },
  metricsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  metricBox: {
    flex: 1,
    minWidth: 120,
    backgroundColor: COLORS.surfaceSolid,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    padding: 14,
    alignItems: 'flex-start',
    gap: 4,
  },
  metricVal: { ...TYPE.display, color: COLORS.textPrimary, fontSize: 28 },
  metricLbl: { ...TYPE.micro, color: COLORS.textMuted },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tab: {
    flex: 1,
    minWidth: 110,
    paddingVertical: 11,
    paddingHorizontal: 10,
    alignItems: 'center',
    backgroundColor: COLORS.surfaceSolid,
    borderRadius: RADIUS.xs,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tabActive: { borderColor: COLORS.primary, backgroundColor: 'rgba(255, 77, 46, 0.12)' },
  tabText: { ...TYPE.micro, color: COLORS.textSecondary, fontWeight: '800' },
  tabTextActive: { color: COLORS.primary },
  card: { gap: 12 },
  sectionKicker: { ...TYPE.micro, color: COLORS.cyan },
  input: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.borderHighlight,
    borderRadius: RADIUS.xs,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: COLORS.textPrimary,
    fontSize: 13,
  },
  textArea: { minHeight: 74, textAlignVertical: 'top' },
  diffRow: { flexDirection: 'row', gap: 8 },
  flex1: { flex: 1 },
  diffBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: RADIUS.xs,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bg,
  },
  diffActive: { backgroundColor: COLORS.surfaceElevated, borderColor: COLORS.cyan },
  diffText: { ...TYPE.micro, color: COLORS.textMuted },
  diffTextActive: { color: COLORS.cyan },
  btnPrimary: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.sm,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  btnPrimaryText: { ...TYPE.micro, color: '#FFFFFF', fontWeight: '900', fontSize: 12 },
  usersList: { gap: 10 },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceSolid,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    padding: 14,
    gap: 10,
  },
  userName: { color: COLORS.textPrimary, fontWeight: '800', fontSize: 14 },
  userMeta: { ...TYPE.mono, color: COLORS.textSecondary, fontSize: 11, marginTop: 3 },
  purgeBtn: {
    backgroundColor: 'rgba(255, 59, 92, 0.14)',
    borderWidth: 1,
    borderColor: COLORS.danger,
    borderRadius: RADIUS.xs,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  purgeText: { ...TYPE.micro, color: COLORS.danger, fontWeight: '800' },
});

export default AdminScreen;
