import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Platform,
  StyleSheet,
  ScrollView,
  Modal,
  useWindowDimensions,
} from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import Card from '../components/Card';
import { COLORS, CONTENT_MAX_WIDTH, RADIUS, TYPE } from '../theme';
import { CardItem } from '../hooks/useGame';
import { soundEngine } from '../utils/soundEngine';

const MultiplayerArenaScreen: React.FC = () => {
  const { user, addToast } = useAuth();
  const { connected, getSocket } = useSocket();
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { width } = useWindowDimensions();

  const [room, setRoom] = useState<any>(route.params?.room || null);
  const [board, setBoard] = useState<CardItem[]>([]);
  const [myScore, setMyScore] = useState(0);
  const [oppScore, setOppScore] = useState(0);
  const [myMoves, setMyMoves] = useState(0);
  const [oppMoves, setOppMoves] = useState(0);
  const [currentTurn, setCurrentTurn] = useState<string | null>(null);
  const [gameStatus, setGameStatus] = useState<'lobby' | 'playing' | 'gameover'>('lobby');
  const [winner, setWinner] = useState<string | null>(null);
  const [didWin, setDidWin] = useState(false);
  const [chat, setChat] = useState<Array<{ sender: string; message: string }>>([]);
  const [chatMsg, setChatMsg] = useState('');
  const [opponentFocusIdx, setOpponentFocusIdx] = useState<number | null>(null);
  const [staticInterference, setStaticInterference] = useState<string | null>(null);

  const roomRef = useRef<any>(room);
  const gameStatusRef = useRef(gameStatus);

  useEffect(() => {
    roomRef.current = room;
  }, [room]);

  useEffect(() => {
    gameStatusRef.current = gameStatus;
  }, [gameStatus]);

  const mySocketId = getSocket()?.id || null;

  useEffect(() => {
    const s = getSocket();
    if (!roomRef.current || !s) {
      navigation.goBack();
      return;
    }

    const syncStats = (scoreHost?: number, scoreGuest?: number, movesHost?: number, movesGuest?: number) => {
      const isHost = roomRef.current?.host?.id === s.id;
      if (scoreHost !== undefined && scoreGuest !== undefined) {
        setMyScore(isHost ? scoreHost : scoreGuest);
        setOppScore(isHost ? scoreGuest : scoreHost);
      }
      if (movesHost !== undefined && movesGuest !== undefined) {
        setMyMoves(isHost ? movesHost : movesGuest);
        setOppMoves(isHost ? movesGuest : movesHost);
      }
    };

    const onRoomReady = (updatedRoom: any) => setRoom(updatedRoom);

    const onGameStarted = ({ board: serverBoard, turn, room: updatedRoom }: any) => {
      setBoard(
        serverBoard.map((_: any, idx: number) => ({
          id: idx,
          value: null,
          isFlipped: false,
          isMatched: false,
        })),
      );
      setCurrentTurn(turn);
      setRoom(updatedRoom);
      setGameStatus('playing');
    };

    const onCardRevealed = ({ cardIndex, value }: any) => {
      setBoard(prev => prev.map((c, idx) => (idx === cardIndex ? { ...c, isFlipped: true, value } : c)));
    };

    const onMatchSuccess = ({ matchIndices, scoreHost, scoreGuest, movesHost, movesGuest }: any) => {
      soundEngine.playMatch(2);
      setBoard(prev => prev.map((c, idx) => (matchIndices.includes(idx) ? { ...c, isMatched: true } : c)));
      syncStats(scoreHost, scoreGuest, movesHost, movesGuest);
    };

    const onMatchFailed = ({ flipBackIndices, nextTurn, movesHost, movesGuest }: any) => {
      soundEngine.playMismatch();
      syncStats(undefined, undefined, movesHost, movesGuest);
      setTimeout(() => {
        setBoard(prev =>
          prev.map((c, idx) => (flipBackIndices.includes(idx) ? { ...c, isFlipped: false, value: null } : c)),
        );
        setCurrentTurn(nextTurn);
      }, 800);
    };

    const onFlipError = (msg: string) => addToast(msg, 'warning');

    const onGameOver = ({ winner: w, room: finalRoom }: any) => {
      setGameStatus('gameover');
      setWinner(w);
      const isHost = finalRoom.host?.id === s.id;
      const won = (w === 'host' && isHost) || (w === 'guest' && !isHost);
      setDidWin(won);
      if (won) soundEngine.playVictory();
      else soundEngine.playDefeat();
      addToast(
        won ? 'Victory!' : w === 'draw' ? 'Draw!' : 'Defeat',
        won ? 'success' : 'info',
      );
    };

    const onOpponentLeft = ({ message }: any) => {
      addToast(message, 'error');
      setTimeout(() => navigation.goBack(), 1500);
    };

    const onReceiveChat = (msg: any) => setChat(prev => [...prev, msg]);
    const onOpponentFocus = ({ cardIndex }: any) => setOpponentFocusIdx(cardIndex);

    const onStreakInterference = ({ targetSocketId, attackerUsername, streak }: any) => {
      if (targetSocketId === s.id) {
        soundEngine.playMismatch();
        setStaticInterference(`${attackerUsername} ${streak}X STREAK // INTERFERENCE`);
        setTimeout(() => setStaticInterference(null), 2600);
      }
    };

    const onPowerActivated = ({ powerId, byUsername, targetSocketId }: any) => {
      soundEngine.playRelic(powerId);
      if (targetSocketId === s.id && (powerId === 'static_interference' || powerId === 'phase_shift')) {
        setStaticInterference(`${byUsername} TRIGGERED ${powerId.toUpperCase()}`);
        setTimeout(() => setStaticInterference(null), 2400);
      } else {
        addToast(`${byUsername} activated ${powerId.replace('_', ' ')}`, 'info');
      }
    };

    const onPowerBlocked = ({ powerId, blockedBy }: any) => {
      addToast(`${blockedBy} blocked ${powerId.replace('_', ' ')}`, 'success');
    };

    const onQuantumRevealResult = ({ cardIndex, value }: any) => {
      addToast(`QUANTUM REVEAL: TILE #${cardIndex + 1} = ${value}`, 'info', 3500);
    };

    s.on('room_ready', onRoomReady);
    s.on('game_started', onGameStarted);
    s.on('card_revealed', onCardRevealed);
    s.on('match_success', onMatchSuccess);
    s.on('match_failed', onMatchFailed);
    s.on('flip_error', onFlipError);
    s.on('game_over', onGameOver);
    s.on('opponent_left', onOpponentLeft);
    s.on('receive_chat', onReceiveChat);
    s.on('opponent_focus', onOpponentFocus);
    s.on('streak_interference', onStreakInterference);
    s.on('power_activated', onPowerActivated);
    s.on('power_blocked', onPowerBlocked);
    s.on('quantum_reveal_result', onQuantumRevealResult);

    return () => {
      s.off('room_ready', onRoomReady);
      s.off('game_started', onGameStarted);
      s.off('card_revealed', onCardRevealed);
      s.off('match_success', onMatchSuccess);
      s.off('match_failed', onMatchFailed);
      s.off('flip_error', onFlipError);
      s.off('game_over', onGameOver);
      s.off('opponent_left', onOpponentLeft);
      s.off('receive_chat', onReceiveChat);
      s.off('opponent_focus', onOpponentFocus);
      s.off('streak_interference', onStreakInterference);
      s.off('power_activated', onPowerActivated);
      s.off('power_blocked', onPowerBlocked);
      s.off('quantum_reveal_result', onQuantumRevealResult);
      if (roomRef.current?.code && gameStatusRef.current !== 'gameover') {
        s.emit('leave_room', { roomCode: roomRef.current.code });
      }
    };
  }, [connected, getSocket, addToast, navigation]);

  if (!room) {
    return null;
  }

  const isHost = room.host?.id === mySocketId;
  const isMyTurn = currentTurn === mySocketId;
  const opponentName = isHost ? room.guest?.username : room.host?.username;
  const cardSize = Math.max(52, Math.floor((Math.min(width, 460) - 96) / 4));
  const gridWidth = (cardSize + 8) * 4;

  const handleStartGame = () => getSocket()?.emit('start_game', { roomCode: room.code });

  const handleFlipCard = (cardIndex: number) => {
    const s = getSocket();
    if (!s || currentTurn !== s.id) return;
    soundEngine.playFlip();
    s.emit('flip_card', { roomCode: room.code, cardIndex });
  };

  const handleHoverCard = (cardIndex: number) => {
    getSocket()?.emit('hover_card', { roomCode: room.code, cardIndex });
  };

  const handleUsePower = (powerId: string) => {
    getSocket()?.emit('use_power', { roomCode: room.code, powerId });
  };

  const handleSendChat = () => {
    const s = getSocket();
    if (!chatMsg.trim() || !s || !user) return;
    s.emit('send_chat', { roomCode: room.code, message: chatMsg, username: user.username });
    setChatMsg('');
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.scroll}>
      <View style={styles.container}>
        <View style={styles.topStrip}>
          <TouchableOpacity
            style={styles.backPill}
            onPress={() => navigation.goBack()}>
            <Text style={styles.backPillText}>← Arena</Text>
          </TouchableOpacity>
          <Text style={styles.badge}>ROOM {room.code}</Text>
          <Text style={styles.badge}>{room.difficulty?.toUpperCase()}</Text>
          {gameStatus === 'playing' && (
            <Text style={[styles.badge, { color: isMyTurn ? COLORS.volt : COLORS.textMuted }]}>
              {isMyTurn ? 'YOUR TURN' : 'OPPONENT TURN'}
            </Text>
          )}
        </View>

        {gameStatus === 'lobby' && (
          <View style={styles.lobbyPanel}>
            <Text style={TYPE.micro}>CYBER DUEL LOBBY</Text>
            <View style={styles.vsRow}>
              <View style={styles.playerBox}>
                <Text style={styles.playerName}>{room.host?.username}</Text>
                <Text style={TYPE.micro}>HOST</Text>
              </View>
              <Text style={styles.vsText}>VS</Text>
              <View style={styles.playerBox}>
                <Text style={styles.playerName}>{room.guest ? room.guest.username : 'WAITING…'}</Text>
                <Text style={TYPE.micro}>GUEST</Text>
              </View>
            </View>
            {room.guest && isHost && (
              <TouchableOpacity style={styles.startBtn} onPress={handleStartGame}>
                <Text style={styles.startText}>INITIALIZE DUEL →</Text>
              </TouchableOpacity>
            )}
            {room.guest && !isHost && (
              <Text style={styles.waitHost}>Awaiting host initialization…</Text>
            )}
          </View>
        )}

        {gameStatus === 'playing' && (
          <>
            <View style={styles.scoreRow}>
              <View style={[styles.scoreCard, isMyTurn && styles.activeTurn]}>
                <Text style={TYPE.micro}>YOU · {user?.username?.toUpperCase()}</Text>
                <Text style={styles.scoreVal}>{myScore}</Text>
                <Text style={styles.scoreMoves}>{myMoves} MOVES</Text>
              </View>
              <View style={[styles.scoreCard, !isMyTurn && styles.activeTurn]}>
                <Text style={TYPE.micro}>{opponentName?.toUpperCase() || 'OPPONENT'}</Text>
                <Text style={styles.scoreVal}>{oppScore}</Text>
                <Text style={styles.scoreMoves}>{oppMoves} MOVES</Text>
              </View>
            </View>

            {staticInterference && (
              <View style={styles.interferenceBanner}>
                <Text style={styles.interferenceText}>{staticInterference}</Text>
              </View>
            )}

            <View style={styles.powerBar}>
              <TouchableOpacity style={styles.powerBtn} onPress={() => handleUsePower('static_interference')}>
                <Text style={styles.powerText}>INTERFERENCE</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.powerBtn} onPress={() => handleUsePower('memory_shield')}>
                <Text style={styles.powerText}>SHIELD</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.powerBtn} onPress={() => handleUsePower('quantum_reveal')}>
                <Text style={styles.powerText}>REVEAL</Text>
              </TouchableOpacity>
            </View>

            <View style={[styles.boardFrame, staticInterference && styles.interferenceBorder]}>
              <View style={[styles.grid, { width: gridWidth }, !isMyTurn && styles.dimmed]}>
                {board.map((card, idx) => (
                  <Card
                    key={idx}
                    card={card}
                    size={cardSize}
                    isOpponentFocused={opponentFocusIdx === idx}
                    onHover={() => handleHoverCard(idx)}
                    onPress={() => handleFlipCard(idx)}
                  />
                ))}
              </View>
            </View>

            <View style={styles.chatPanel}>
              <Text style={TYPE.micro}>COMMS CHANNEL</Text>
              {chat.length === 0 ? (
                <Text style={styles.chatEmpty}>No transmissions yet…</Text>
              ) : (
                chat.slice(-6).map((m, i) => (
                  <Text key={i} style={styles.chatLine}>
                    <Text style={styles.chatSender}>{m.sender}: </Text>
                    {m.message}
                  </Text>
                ))
              )}
              <View style={styles.chatInputRow}>
                <TextInput
                  style={styles.chatInput}
                  placeholder="Transmit message…"
                  placeholderTextColor={COLORS.textMuted}
                  value={chatMsg}
                  onChangeText={setChatMsg}
                  onSubmitEditing={handleSendChat}
                  returnKeyType="send"
                />
                <TouchableOpacity style={styles.sendBtn} onPress={handleSendChat}>
                  <Text style={styles.sendText}>SEND</Text>
                </TouchableOpacity>
              </View>
            </View>
          </>
        )}
      </View>

      <Modal visible={gameStatus === 'gameover'} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={TYPE.micro}>DUEL CONCLUDED</Text>
            <Text style={styles.modalTitle}>
              {winner === 'draw' ? 'DRAW' : didWin ? 'VICTORY' : 'DEFEAT'}
            </Text>
            <View style={styles.scoreRow}>
              <View style={styles.scoreCard}>
                <Text style={styles.scoreVal}>{myScore}</Text>
                <Text style={styles.scoreMoves}>YOU</Text>
              </View>
              <View style={styles.scoreCard}>
                <Text style={styles.scoreVal}>{oppScore}</Text>
                <Text style={styles.scoreMoves}>{opponentName || 'OPPONENT'}</Text>
              </View>
            </View>
            <TouchableOpacity style={styles.startBtn} onPress={() => navigation.goBack()}>
              <Text style={styles.startText}>RETURN TO ARENA →</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
    gap: 14,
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
  topStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingBottom: 10,
  },
  backPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  backPillText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  badge: { ...TYPE.mono, color: COLORS.textPrimary, fontSize: 11, fontWeight: '800' },
  lobbyPanel: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    padding: 22,
    alignItems: 'center',
    gap: 16,
  },
  vsRow: { flexDirection: 'row', alignItems: 'center', gap: 12, width: '100%' },
  playerBox: {
    flex: 1,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.xs,
    padding: 14,
    alignItems: 'center',
    gap: 4,
  },
  playerName: { color: COLORS.textPrimary, fontWeight: '800', fontSize: 14 },
  vsText: { ...TYPE.mono, color: COLORS.primary, fontWeight: '900', fontSize: 16 },
  startBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.xs,
    paddingVertical: 15,
    width: '100%',
    alignItems: 'center',
  },
  startText: { ...TYPE.mono, color: '#FFFFFF', fontWeight: '900', fontSize: 12, letterSpacing: 1.4 },
  waitHost: { color: COLORS.textSecondary, fontSize: 13 },
  scoreRow: { flexDirection: 'row', gap: 10, width: '100%' },
  scoreCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.xs,
    padding: 14,
    alignItems: 'center',
    gap: 2,
  },
  activeTurn: { borderColor: COLORS.volt },
  scoreVal: { ...TYPE.mono, color: COLORS.textPrimary, fontSize: 24, fontWeight: '900' },
  scoreMoves: { ...TYPE.mono, color: COLORS.textMuted, fontSize: 10 },
  interferenceBanner: {
    backgroundColor: 'rgba(255, 77, 46, 0.2)',
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: RADIUS.xs,
    paddingVertical: 8,
    alignItems: 'center',
  },
  interferenceText: { ...TYPE.mono, color: COLORS.primary, fontSize: 11, fontWeight: '900' },
  powerBar: { flexDirection: 'row', gap: 8, justifyContent: 'center', flexWrap: 'wrap' },
  powerBtn: {
    borderWidth: 1,
    borderColor: COLORS.cyan,
    backgroundColor: 'rgba(56, 189, 248, 0.08)',
    borderRadius: RADIUS.xs,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  powerText: { ...TYPE.mono, color: COLORS.cyan, fontSize: 10, fontWeight: '800' },
  boardFrame: {
    backgroundColor: COLORS.bgSecondary,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    padding: 12,
    alignItems: 'center',
    alignSelf: 'center',
    width: '100%',
    maxWidth: 480,
  },
  interferenceBorder: { borderColor: COLORS.primary, borderWidth: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  dimmed: { opacity: 0.7 },
  chatPanel: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    padding: 16,
    gap: 8,
  },
  chatEmpty: { color: COLORS.textMuted, fontSize: 12 },
  chatLine: { color: COLORS.textPrimary, fontSize: 13 },
  chatSender: { ...TYPE.mono, color: COLORS.cyan, fontWeight: '700' },
  chatInputRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  chatInput: {
    flex: 1,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.xs,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: COLORS.textPrimary,
  },
  sendBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.xs,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  sendText: { ...TYPE.mono, color: '#FFFFFF', fontWeight: '900', fontSize: 11 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(9, 10, 15, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalBox: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderHighlight,
    borderRadius: RADIUS.sm,
    padding: 24,
    alignItems: 'center',
    gap: 14,
  },
  modalTitle: { color: COLORS.textPrimary, fontSize: 28, fontWeight: '900', letterSpacing: 2 },
});

export default MultiplayerArenaScreen;
