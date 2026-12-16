import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  ScrollView,
  useWindowDimensions,
  Modal,
} from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { API_BASE } from '../config';
import { useGame, Difficulty } from '../hooks/useGame';
import Card from '../components/Card';
import NeuralHUD from '../components/NeuralHUD';
import SectorMap, { SectorItem, RelicItem } from '../components/SectorMap';
import ResultModal from '../components/ResultModal';
import { COLORS, CONTENT_MAX_WIDTH, RADIUS, TYPE } from '../theme';

const DIFFICULTIES: Array<{ key: Difficulty; code: string; grid: string; label: string }> = [
  { key: 'easy', code: '01', grid: '8 TILES', label: 'EASY' },
  { key: 'medium', code: '02', grid: '16 TILES', label: 'MEDIUM' },
  { key: 'hard', code: '03', grid: '24 TILES', label: 'HARD' },
  { key: 'singularity', code: '04', grid: '32 TILES', label: 'BOSS' },
];

const THEMES = [
  { key: 'neon-brain', label: 'CORTEX CYAN' },
  { key: 'space-nebula', label: 'ASTRAL BONE' },
  { key: 'magic-runes', label: 'QUANTUM VOLT' },
  { key: 'retro-pixel', label: 'VERMILION' },
];

const GameScreen: React.FC = () => {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { width } = useWindowDimensions();
  const { authHeaders, addToast } = useAuth();

  const challenge = route.params?.challenge || null;
  const calibrationDiff: Difficulty | null = route.params?.calibrationDifficulty || null;
  const initialDiff: Difficulty = challenge?.difficulty || calibrationDiff || 'medium';

  const [modeTab, setModeTab] = useState<'expeditions' | 'quick'>(challenge || calibrationDiff ? 'quick' : 'expeditions');
  const [difficulty, setDifficulty] = useState<Difficulty>(initialDiff);
  const [cardTheme, setCardTheme] = useState('neon-brain');
  const [activeSector, setActiveSector] = useState<SectorItem | null>(null);

  const [sectors, setSectors] = useState<SectorItem[]>([
    {
      id: 'sector_01',
      code: '01',
      name: 'Neon Cortex',
      subtitle: 'Cyber Synth-Grid',
      difficulty: 'easy',
      pairs: 4,
      theme: 'neon-brain',
      shardReward: 20,
      accent: '#0284C7',
      description: 'Reclaim the outer synth-grid with fast 8-card pattern recall.',
      starsEarned: 0,
      bestTimeMs: null,
    },
    {
      id: 'sector_02',
      code: '02',
      name: 'Astral Drift',
      subtitle: 'Zero-G Cosmic Drift',
      difficulty: 'medium',
      pairs: 8,
      theme: 'space-nebula',
      shardReward: 40,
      accent: '#7C3AED',
      description: 'Anchor 16 orbital memory nodes across drifting space.',
      starsEarned: 0,
      bestTimeMs: null,
    },
    {
      id: 'sector_03',
      code: '03',
      name: 'Quantum Sanctum',
      subtitle: 'Encrypted Holo-Runes',
      difficulty: 'hard',
      pairs: 12,
      theme: 'magic-runes',
      shardReward: 70,
      accent: '#D97706',
      description: 'Decode 24 ancient quantum runes under rising pressure.',
      starsEarned: 0,
      bestTimeMs: null,
    },
    {
      id: 'sector_04',
      code: '04',
      name: 'The Singularity',
      subtitle: 'Boss · Glitch & Distortion',
      difficulty: 'hard',
      pairs: 16,
      theme: 'retro-pixel',
      shardReward: 120,
      accent: '#4F46E5',
      isBoss: true,
      description: 'Face 32 cards with Glitch Tiles and Time Distortion pulses.',
      starsEarned: 0,
      bestTimeMs: null,
    },
  ]);
  const [relics, setRelics] = useState<RelicItem[]>([
    { id: 'sonar_pulse', name: 'Sonar Pulse', icon: '📡', cost: 30, description: 'Highlights 2 matching unflipped cards for 0.8s.' },
    { id: 'chrono_anchor', name: 'Chrono Anchor', icon: '⏳', cost: 45, description: 'Freezes timer & distortion for 5s once per run.' },
  ]);
  const [neuralShards, setNeuralShards] = useState(0);
  const [unlockedRelics, setUnlockedRelics] = useState<string[]>([]);

  const loadExpeditions = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API_BASE}/expeditions`, authHeaders());
      if (data.success) {
        setSectors(data.sectors || []);
        setRelics(data.relics || []);
        setNeuralShards(data.neuralShards || 0);
        setUnlockedRelics(data.unlockedRelics || []);
      }
    } catch {
      // ignore
    }
  }, [authHeaders]);

  useEffect(() => {
    loadExpeditions();
  }, [loadExpeditions]);

  const {
    cards,
    moves,
    matchesFound,
    time,
    elapsedMs,
    score,
    gameStatus,
    flipLog,
    pairs,
    combo,
    multiplier,
    mismatchIndices,
    sonarIndices,
    sonarUsed,
    chronoUsed,
    chronoActive,
    distortionActive,
    startGame,
    pauseGame,
    flipCard,
    resetGame,
    triggerSonarPulse,
    triggerChronoAnchor,
  } = useGame(difficulty);

  useEffect(() => {
    if (challenge?.difficulty) {
      setModeTab('quick');
      setActiveSector(null);
      setDifficulty(challenge.difficulty);
      resetGame();
    } else if (calibrationDiff) {
      setModeTab('quick');
      setActiveSector(null);
      setDifficulty(calibrationDiff);
      resetGame();
    }
  }, [challenge?._id, challenge?.difficulty, calibrationDiff, resetGame]);

  const handleSelectSector = (sec: SectorItem) => {
    setActiveSector(sec);
    setDifficulty(sec.difficulty);
    setCardTheme(sec.theme);
    setTimeout(() => {
      startGame();
    }, 60);
  };

  const handleUnlockRelic = async (relicId: string) => {
    try {
      const { data } = await axios.post(`${API_BASE}/expeditions/unlock-relic`, { relicId }, authHeaders());
      if (data.success) {
        setNeuralShards(data.neuralShards);
        setUnlockedRelics(data.unlockedRelics);
        addToast(data.message, 'success');
      }
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Could not unlock relic', 'error');
    }
  };

  const cardSize = Math.max(58, Math.floor((Math.min(width, 460) - 96) / 4));
  const gridWidth = (cardSize + 8) * 4 + 4;

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.scroll}>
      <View style={styles.container}>
        {gameStatus === 'idle' && (
          <View style={styles.setupWrap}>
            <View style={styles.topHeader}>
              <View>
                <Text style={TYPE.micro}>{challenge ? 'DIRECTIVE RUN' : 'SECTOR OPERATIONS'}</Text>
                <Text style={styles.title}>{challenge ? challenge.title : 'EXPEDITIONS'}</Text>
              </View>
              {!challenge && (
                <View style={styles.modeSwitch}>
                  <TouchableOpacity
                    style={[styles.modeBtn, modeTab === 'expeditions' && styles.modeBtnActive]}
                    onPress={() => setModeTab('expeditions')}>
                    <Text style={[styles.modeText, modeTab === 'expeditions' && styles.modeTextActive]}>
                      WORLDS
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.modeBtn, modeTab === 'quick' && styles.modeBtnActive]}
                    onPress={() => {
                      setActiveSector(null);
                      setModeTab('quick');
                    }}>
                    <Text style={[styles.modeText, modeTab === 'quick' && styles.modeTextActive]}>
                      CUSTOM
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>

            {challenge && (
              <View style={styles.challengeStrip}>
                <Text style={styles.challengeTag}>TARGET CONSTRAINTS</Text>
                <Text style={styles.challengeMeta}>
                  TIME &lt;= {challenge.targetTime}S · MOVES &lt;= {challenge.targetMoves} · +{challenge.pointsReward} PTS
                </Text>
              </View>
            )}

            {modeTab === 'expeditions' && !challenge ? (
              <SectorMap
                sectors={sectors}
                relics={relics}
                neuralShards={neuralShards}
                unlockedRelics={unlockedRelics}
                onSelectSector={handleSelectSector}
                onUnlockRelic={handleUnlockRelic}
                onLaunchLabGame={gameId => navigation.navigate('MiniGames', { gameId })}
              />
            ) : (
              <View style={styles.customBox}>
                <Text style={TYPE.micro}>CHOOSE DIFFICULTY</Text>
                <View style={styles.diffRow}>
                  {DIFFICULTIES.map(d => {
                    const active = difficulty === d.key;
                    const locked = !!challenge && !active;
                    return (
                      <TouchableOpacity
                        key={d.key}
                        disabled={locked}
                        onPress={() => !challenge && setDifficulty(d.key)}
                        style={[styles.diffBtn, active && styles.diffBtnActive, locked && styles.locked]}>
                        <Text style={styles.diffCode}>{d.code}</Text>
                        <Text style={styles.diffLabel}>{d.label}</Text>
                        <Text style={styles.diffGrid}>{d.grid}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={[TYPE.micro, { marginTop: 8 }]}>CARD STYLE</Text>
                <View style={styles.themeRow}>
                  {THEMES.map(t => (
                    <TouchableOpacity
                      key={t.key}
                      onPress={() => setCardTheme(t.key)}
                      style={[styles.themeBtn, cardTheme === t.key && styles.themeBtnActive]}>
                      <Text style={styles.themeText}>{t.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <TouchableOpacity style={styles.startBtn} onPress={startGame}>
                  <Text style={styles.startText}>INITIALIZE MATRIX →</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}

        {(gameStatus === 'playing' || gameStatus === 'paused') && (
          <View style={styles.boardWrap}>
            {activeSector && (
              <View style={styles.sectorHeader}>
                <Text style={styles.sectorLabel}>
                  {`SECTOR ${activeSector.code} // ${activeSector.name.toUpperCase()}`}
                </Text>
              </View>
            )}

            <NeuralHUD
              time={time}
              moves={moves}
              matchesFound={matchesFound}
              pairs={pairs}
              multiplier={multiplier}
              combo={combo}
              gameStatus={gameStatus}
              unlockedRelics={unlockedRelics}
              sonarUsed={sonarUsed}
              chronoUsed={chronoUsed}
              chronoActive={chronoActive}
              distortionActive={distortionActive}
              onSonar={triggerSonarPulse}
              onChrono={triggerChronoAnchor}
              onPause={pauseGame}
            />

            <View style={[styles.boardFrame, distortionActive && styles.distortionBorder]}>
              <View style={[styles.grid, { width: gridWidth }]}>
                {cards.map(card => (
                  <Card
                    key={card.id}
                    card={card}
                    cardTheme={cardTheme}
                    size={cardSize}
                    isMismatched={mismatchIndices.includes(card.id)}
                    isSonarTarget={sonarIndices.includes(card.id)}
                    onPress={() => flipCard(card.id)}
                  />
                ))}
              </View>
            </View>

            <TouchableOpacity
              style={styles.abortBtn}
              onPress={() => {
                setActiveSector(null);
                resetGame();
              }}>
              <Text style={styles.abortText}>ABORT SESSION</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <Modal visible={gameStatus === 'paused'} transparent animationType="fade">
        <View style={styles.pauseOverlay}>
          <View style={styles.pauseBox}>
            <Text style={TYPE.micro}>SESSION SUSPENDED</Text>
            <Text style={styles.pauseTitle}>PAUSED</Text>
            <View style={styles.pauseBtns}>
              <TouchableOpacity style={[styles.pBtn, styles.pBtnPrimary]} onPress={pauseGame}>
                <Text style={styles.pBtnDark}>RESUME</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.pBtn, styles.pBtnSecondary]}
                onPress={() => {
                  setActiveSector(null);
                  resetGame();
                }}>
                <Text style={styles.pBtnLight}>EXIT</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <ResultModal
        visible={gameStatus === 'complete'}
        score={score}
        moves={moves}
        time={time}
        elapsedMs={elapsedMs}
        difficulty={difficulty}
        flipLog={flipLog}
        challengeId={challenge?._id || null}
        sectorId={activeSector?.id || null}
        sectorName={activeSector?.name || null}
        onPlayAgain={() => {
          resetGame();
          setTimeout(startGame, 100);
        }}
        onExit={() => {
          setActiveSector(null);
          resetGame();
          loadExpeditions();
          navigation.setParams({ challenge: undefined, calibrationDifficulty: undefined });
        }}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { flexGrow: 1, padding: 16, paddingBottom: 48 },
  container: {
    width: '100%',
    maxWidth: CONTENT_MAX_WIDTH,
    alignSelf: 'center',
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
  setupWrap: { gap: 18 },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    flexWrap: 'wrap',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingBottom: 14,
  },
  title: { fontSize: 28, fontWeight: '900', color: COLORS.textPrimary, letterSpacing: -0.6, marginTop: 2 },
  modeSwitch: { flexDirection: 'row', borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.xs },
  modeBtn: { paddingHorizontal: 14, paddingVertical: 8 },
  modeBtnActive: { backgroundColor: COLORS.primary },
  modeText: { ...TYPE.mono, color: COLORS.textSecondary, fontSize: 11, fontWeight: '800' },
  modeTextActive: { color: '#FFFFFF' },
  challengeStrip: {
    borderLeftWidth: 3,
    borderLeftColor: COLORS.volt,
    backgroundColor: COLORS.surface,
    padding: 14,
    gap: 4,
  },
  challengeTag: { ...TYPE.micro, color: COLORS.volt },
  challengeMeta: { ...TYPE.mono, color: COLORS.textPrimary, fontSize: 12 },
  customBox: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    padding: 18,
    gap: 14,
  },
  diffRow: { flexDirection: 'row', gap: 8 },
  diffBtn: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    paddingVertical: 14,
    alignItems: 'center',
    gap: 4,
  },
  diffBtnActive: { borderColor: COLORS.mint, backgroundColor: 'rgba(142, 240, 214, 0.16)' },
  locked: { opacity: 0.35 },
  diffCode: { ...TYPE.mono, color: COLORS.textMuted, fontSize: 10 },
  diffLabel: { color: COLORS.textPrimary, fontWeight: '900', fontSize: 12, letterSpacing: 0.8 },
  diffGrid: { ...TYPE.mono, color: COLORS.textSecondary, fontSize: 10 },
  themeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  themeBtn: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    paddingVertical: 11,
    alignItems: 'center',
  },
  themeBtnActive: { borderColor: COLORS.mint, backgroundColor: 'rgba(142, 240, 214, 0.14)' },
  themeText: { ...TYPE.mono, color: COLORS.textPrimary, fontWeight: '700', fontSize: 11 },
  startBtn: {
    backgroundColor: COLORS.mint,
    borderRadius: RADIUS.pill,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 4,
  },
  startText: { ...TYPE.mono, color: COLORS.darkInk, fontSize: 13, fontWeight: '900', letterSpacing: 1.4 },
  boardWrap: { alignItems: 'center', gap: 14, maxWidth: 480, width: '100%', alignSelf: 'center' },
  sectorHeader: { alignSelf: 'flex-start' },
  sectorLabel: { ...TYPE.mono, color: COLORS.cyan, fontSize: 11, fontWeight: '800', letterSpacing: 1.2 },
  boardFrame: {
    backgroundColor: COLORS.bgSecondary,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    padding: 12,
    width: '100%',
    alignItems: 'center',
  },
  distortionBorder: { borderColor: COLORS.primary, borderWidth: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  abortBtn: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.xs,
    paddingVertical: 9,
    paddingHorizontal: 18,
  },
  abortText: { ...TYPE.mono, color: COLORS.textSecondary, fontWeight: '700', fontSize: 11 },
  pauseOverlay: {
    flex: 1,
    backgroundColor: 'rgba(9, 10, 15, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 28,
  },
  pauseBox: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: COLORS.surfaceSolid,
    borderWidth: 1,
    borderColor: COLORS.borderHighlight,
    borderRadius: RADIUS.lg,
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },
  pauseTitle: { color: COLORS.textPrimary, fontSize: 24, fontWeight: '900', letterSpacing: 2 },
  pauseBtns: { flexDirection: 'row', gap: 10, width: '100%', marginTop: 6 },
  pBtn: { flex: 1, paddingVertical: 13, borderRadius: RADIUS.xs, alignItems: 'center' },
  pBtnPrimary: { backgroundColor: COLORS.primary },
  pBtnSecondary: { borderWidth: 1, borderColor: COLORS.border },
  pBtnDark: { ...TYPE.mono, color: '#FFFFFF', fontWeight: '900', fontSize: 12 },
  pBtnLight: { ...TYPE.mono, color: COLORS.textPrimary, fontWeight: '800', fontSize: 12 },
});

export default GameScreen;
