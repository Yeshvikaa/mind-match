import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Platform,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import { useOdyssey } from '../context/OdysseyContext';
import { useSocket } from '../context/SocketContext';
import { COLORS, CONTENT_MAX_WIDTH, RADIUS, TYPE } from '../theme';
import { Difficulty } from '../hooks/useGame';

const MultiplayerScreen: React.FC = () => {
  const { user, addToast } = useAuth();
  const { odysseyState } = useOdyssey();
  const { connected, getSocket } = useSocket();
  const navigation = useNavigation<any>();

  const [tab, setTab] = useState<'create' | 'join' | 'quick' | 'ranked'>('create');
  const [joinCode, setJoinCode] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [waiting, setWaiting] = useState(false);
  const [createdRoom, setCreatedRoom] = useState<any>(null);

  const createdRoomRef = useRef<any>(null);
  const navigatingToArenaRef = useRef(false);

  useEffect(() => {
    const s = getSocket();
    if (!s) {
      return;
    }

    const onRoomCreated = (room: any) => {
      createdRoomRef.current = room;
      setCreatedRoom(room);
      setWaiting(true);
      addToast(`Room ${room.code} created! Waiting for opponent…`, 'info');
    };

    const onRoomReady = (room: any) => {
      navigatingToArenaRef.current = true;
      setWaiting(false);
      addToast('Opponent joined! Starting…', 'success');
      navigation.navigate('MultiplayerArena', { room });
    };

    const onJoinError = (msg: string) => {
      addToast(msg, 'error');
      setWaiting(false);
    };

    s.on('room_created', onRoomCreated);
    s.on('room_ready', onRoomReady);
    s.on('join_error', onJoinError);

    return () => {
      s.off('room_created', onRoomCreated);
      s.off('room_ready', onRoomReady);
      s.off('join_error', onJoinError);
      if (createdRoomRef.current && !navigatingToArenaRef.current) {
        s.emit('leave_room', { roomCode: createdRoomRef.current.code });
      }
    };
  }, [connected, getSocket, addToast, navigation]);

  const handleCreateRoom = () => {
    const s = getSocket();
    if (!s || !s.connected || !user) {
      addToast('Connecting to multiplayer server…', 'warning');
      return;
    }
    navigatingToArenaRef.current = false;
    s.emit('create_room', { username: user.username, difficulty });
  };

  const handleJoinRoom = () => {
    const s = getSocket();
    if (!s || !s.connected || !joinCode.trim() || !user) {
      return;
    }
    navigatingToArenaRef.current = false;
    s.emit('join_room', { username: user.username, roomCode: joinCode.trim().toUpperCase() });
  };

  const handleQuickMatch = () => {
    const s = getSocket();
    if (!s || !s.connected || !user) {
      addToast('Connecting to multiplayer server…', 'warning');
      return;
    }
    navigatingToArenaRef.current = false;
    setWaiting(true);
    addToast('Finding a match…', 'info');
    s.emit('quick_match', { username: user.username });
  };

  const handleRankedMatch = () => {
    const s = getSocket();
    if (!s || !s.connected || !user) {
      addToast('Connecting to Ranked Arena…', 'warning');
      return;
    }
    navigatingToArenaRef.current = false;
    setWaiting(true);
    addToast('Searching Ranked Cyber Arena…', 'info');
    s.emit('ranked_match', { username: user.username, elo: odysseyState?.ranked_elo || 1000 });
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.scroll}>
      <View style={styles.container}>
        <View style={styles.header}>
          <View>
            <Text style={TYPE.micro}>REAL-TIME 1V1 MULTIPLAYER</Text>
            <Text style={styles.title}>Cyber Arena</Text>
          </View>
          <View style={styles.rankBadge}>
            <Text style={TYPE.micro}>RANKED TIER</Text>
            <Text style={styles.rankVal}>
              {odysseyState?.ranked_tier || 'Bronze'} · {odysseyState?.ranked_elo || 1000}
            </Text>
          </View>
        </View>

        <View style={styles.tabs}>
          {(['create', 'join', 'quick', 'ranked'] as const).map(t => (
            <TouchableOpacity
              key={t}
              style={[styles.tab, tab === t && styles.tabActive]}
              onPress={() => {
                setTab(t);
                setWaiting(false);
              }}>
              <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
                {t.toUpperCase()}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.panel}>
          {tab === 'create' && !waiting && (
            <>
              <Text style={TYPE.micro}>SELECT GRID COMPLEXITY</Text>
              <View style={styles.diffRow}>
                {(['easy', 'medium', 'hard'] as Difficulty[]).map(d => (
                  <TouchableOpacity
                    key={d}
                    style={[styles.diffBtn, difficulty === d && styles.diffBtnActive]}
                    onPress={() => setDifficulty(d)}>
                    <Text style={styles.diffText}>{d.toUpperCase()}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TouchableOpacity
                style={[styles.btnPrimary, !connected && styles.disabled]}
                onPress={handleCreateRoom}
                disabled={!connected}>
                <Text style={styles.btnTextDark}>{connected ? 'INITIALIZE ROOM →' : 'CONNECTING…'}</Text>
              </TouchableOpacity>
            </>
          )}

          {tab === 'create' && waiting && createdRoom && (
            <View style={styles.waitBox}>
              <Text style={TYPE.micro}>INVITE FREQUENCY</Text>
              <Text style={styles.roomCode}>{createdRoom.code}</Text>
              <ActivityIndicator size="small" color={COLORS.primary} style={styles.loader} />
              <Text style={styles.waitText}>Transmit this room code to your opponent.</Text>
            </View>
          )}

          {tab === 'join' && (
            <>
              <Text style={TYPE.micro}>ENTER ROOM CODE</Text>
              <TextInput
                style={styles.codeInput}
                placeholder="MM-4829"
                placeholderTextColor={COLORS.textMuted}
                value={joinCode}
                onChangeText={t => setJoinCode(t.toUpperCase())}
                autoCapitalize="characters"
                onSubmitEditing={handleJoinRoom}
              />
              <TouchableOpacity
                style={[styles.btnPrimary, (!connected || !joinCode.trim()) && styles.disabled]}
                onPress={handleJoinRoom}
                disabled={!connected || !joinCode.trim()}>
                <Text style={styles.btnTextDark}>{connected ? 'CONNECT TO ROOM →' : 'CONNECTING…'}</Text>
              </TouchableOpacity>
            </>
          )}

          {tab === 'quick' && (
            <View style={styles.waitBox}>
              <Text style={styles.quickTitle}>CASUAL MATCHMAKING</Text>
              <Text style={styles.waitText}>
                Instant pairing with an active explorer on the grid.
              </Text>
              {waiting ? (
                <ActivityIndicator size="large" color={COLORS.volt} style={styles.loader} />
              ) : (
                <TouchableOpacity
                  style={[styles.btnVolt, !connected && styles.disabled]}
                  onPress={handleQuickMatch}
                  disabled={!connected}>
                  <Text style={styles.btnTextDark}>{connected ? 'FIND OPPONENT →' : 'CONNECTING…'}</Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {tab === 'ranked' && (
            <View style={styles.waitBox}>
              <Text style={styles.quickTitle}>RANKED CYBER DUEL</Text>
              <Text style={styles.waitText}>
                Competitive 1v1 · Current standing: {odysseyState?.ranked_tier || 'Bronze'} ({odysseyState?.ranked_elo || 1000} ELO)
              </Text>
              {waiting ? (
                <ActivityIndicator size="large" color={COLORS.primary} style={styles.loader} />
              ) : (
                <TouchableOpacity
                  style={[styles.btnPrimary, { width: '100%' }, !connected && styles.disabled]}
                  onPress={handleRankedMatch}
                  disabled={!connected}>
                  <Text style={styles.btnTextDark}>{connected ? 'ENTER RANKED QUEUE →' : 'CONNECTING…'}</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>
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
    gap: 18,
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingBottom: 14,
  },
  title: { fontSize: 28, fontWeight: '900', color: COLORS.textPrimary, letterSpacing: -0.6, marginTop: 2 },
  rankBadge: { alignItems: 'flex-end' },
  rankVal: { ...TYPE.mono, color: COLORS.volt, fontSize: 13, fontWeight: '800', marginTop: 2 },
  tabs: { flexDirection: 'row', borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.xs },
  tab: { flex: 1, paddingVertical: 11, alignItems: 'center', borderRightWidth: 1, borderRightColor: COLORS.border },
  tabActive: { backgroundColor: COLORS.primary },
  tabText: { ...TYPE.mono, color: COLORS.textSecondary, fontWeight: '800', fontSize: 11 },
  tabTextActive: { color: '#FFFFFF' },
  panel: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    padding: 20,
    gap: 16,
  },
  diffRow: { flexDirection: 'row', gap: 8 },
  diffBtn: {
    flex: 1,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.xs,
    paddingVertical: 13,
    alignItems: 'center',
  },
  diffBtnActive: { borderColor: COLORS.primary, backgroundColor: 'rgba(255, 77, 46, 0.14)' },
  diffText: { ...TYPE.mono, color: COLORS.textPrimary, fontWeight: '800', fontSize: 12 },
  btnPrimary: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.xs,
    paddingVertical: 15,
    alignItems: 'center',
  },
  btnVolt: {
    backgroundColor: COLORS.volt,
    borderRadius: RADIUS.xs,
    paddingVertical: 15,
    width: '100%',
    alignItems: 'center',
    marginTop: 8,
  },
  btnTextDark: { ...TYPE.mono, color: '#FFFFFF', fontWeight: '900', fontSize: 12, letterSpacing: 1.4 },
  codeInput: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.borderHighlight,
    borderRadius: RADIUS.xs,
    paddingVertical: 14,
    color: COLORS.textPrimary,
    ...TYPE.mono,
    fontSize: 24,
    fontWeight: '900',
    textAlign: 'center',
    letterSpacing: 4,
  },
  waitBox: { alignItems: 'center', paddingVertical: 10, gap: 10 },
  roomCode: {
    ...TYPE.mono,
    fontSize: 34,
    fontWeight: '900',
    color: COLORS.volt,
    letterSpacing: 4,
    marginVertical: 6,
  },
  loader: { marginVertical: 6 },
  quickTitle: { color: COLORS.textPrimary, fontSize: 18, fontWeight: '900', letterSpacing: 0.6 },
  waitText: { color: COLORS.textSecondary, fontSize: 13, textAlign: 'center' },
  disabled: { opacity: 0.45 },
});

export default MultiplayerScreen;
