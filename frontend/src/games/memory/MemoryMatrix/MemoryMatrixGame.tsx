import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated, Easing, ScrollView } from 'react-native';
import NeuralGlyph from '../../../components/NeuralGlyph';
import { COLORS, RADIUS, TYPE } from '../../../theme';
import { soundEngine } from '../../../utils/soundEngine';
import { LabPlayProps } from '../MemoryLabGame';
import {
  MATRIX_MODES,
  MatrixMode,
  MatrixLevelConfig,
  GeneratedMatrixRound,
  getMatrixLevelConfig,
  generateMatrixRound,
} from './matrixEngine';

const MemoryMatrixGame: React.FC<LabPlayProps> = ({
  level,
  hintSignal,
  onScoreDelta,
  onMistake,
  onHintText,
  onFeedback,
  onComplete,
}) => {
  const [mode, setMode] = useState<MatrixMode>('classic');
  const [wave, setWave] = useState(1);
  const [survivalLives, setSurvivalLives] = useState(3);
  const [combo, setCombo] = useState(0);
  const [phase, setPhase] = useState<'memorize' | 'rotating' | 'play'>('memorize');
  const [seqFlashIdx, setSeqFlashIdx] = useState<number>(-1);
  const [pickedOrder, setPickedOrder] = useState<number[]>([]);
  const [wrongTile, setWrongTile] = useState<number | null>(null);

  const [config, setConfig] = useState<MatrixLevelConfig>(() => getMatrixLevelConfig(level, 'classic', 1));
  const [roundData, setRoundData] = useState<GeneratedMatrixRound>(() =>
    generateMatrixRound(getMatrixLevelConfig(level, 'classic', 1), 'classic'),
  );

  const mistakesRef = useRef(0);
  const totalTargetsRef = useRef(0);
  const timerRefs = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const countdownAnim = useRef(new Animated.Value(1)).current;
  const gridRotateAnim = useRef(new Animated.Value(0)).current;
  const tilePopAnim = useRef(new Animated.Value(1)).current;

  const clearTimers = () => {
    timerRefs.current.forEach(t => clearTimeout(t));
    timerRefs.current = [];
  };

  const startRound = useCallback(
    (targetMode: MatrixMode, targetWave: number) => {
      clearTimers();
      const cfg = getMatrixLevelConfig(level, targetMode, targetWave);
      const data = generateMatrixRound(cfg, targetMode);
      setConfig(cfg);
      setRoundData(data);
      setPickedOrder([]);
      setWrongTile(null);
      setPhase('memorize');
      setSeqFlashIdx(-1);

      gridRotateAnim.setValue(0);
      countdownAnim.setValue(1);
      Animated.timing(countdownAnim, {
        toValue: 0,
        duration: cfg.memorizeMs,
        easing: Easing.linear,
        useNativeDriver: false,
      }).start();

      // Sequential activation pulse for sequence / reverse modes
      if (targetMode === 'sequence' || targetMode === 'reverse') {
        const stepMs = Math.max(240, Math.floor(cfg.memorizeMs / Math.max(1, data.targets.length)));
        data.targets.forEach((_, idx) => {
          const t = setTimeout(() => {
            setSeqFlashIdx(idx);
            soundEngine.playFlip();
          }, idx * stepMs);
          timerRefs.current.push(t);
        });
      }

      const endTimer = setTimeout(() => {
        setSeqFlashIdx(-1);
        if (cfg.rotateAfterMemorize) {
          setPhase('rotating');
          Animated.timing(gridRotateAnim, {
            toValue: 1,
            duration: 550,
            easing: Easing.inOut(Easing.cubic),
            useNativeDriver: true,
          }).start(() => {
            gridRotateAnim.setValue(0);
            setPhase('play');
          });
        } else {
          setPhase('play');
        }
      }, cfg.memorizeMs + 150);
      timerRefs.current.push(endTimer);
    },
    [level, countdownAnim, gridRotateAnim],
  );

  useEffect(() => {
    mistakesRef.current = 0;
    totalTargetsRef.current = 0;
    setWave(1);
    setSurvivalLives(3);
    setCombo(0);
    startRound(mode, 1);
    return clearTimers;
  }, [level, mode, startRound]);

  useEffect(() => {
    if (hintSignal === 0) return;
    if (mode === 'sequence' || mode === 'reverse') {
      const nextTile = roundData.expectedOrder[pickedOrder.length];
      if (nextTile !== undefined) {
        onHintText(`Next coordinate in ${mode} order is cell #${nextTile + 1}.`);
      }
    } else {
      const missing = roundData.expectedOrder.find(t => !pickedOrder.includes(t));
      if (missing !== undefined) {
        onHintText(`Coordinate #${missing + 1} is an active target cell.`);
      }
    }
  }, [hintSignal]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleTileTap = (idx: number) => {
    if (phase !== 'play') return;
    if (pickedOrder.includes(idx)) return;

    const isSequential = mode === 'sequence' || mode === 'reverse';
    const isCorrect = isSequential
      ? idx === roundData.expectedOrder[pickedOrder.length]
      : roundData.expectedOrder.includes(idx);

    if (isCorrect) {
      const nextCombo = combo + 1;
      const mult = Math.min(4, 1 + Math.floor(nextCombo / 3));
      setCombo(nextCombo);
      soundEngine.playMatch(mult);

      tilePopAnim.setValue(0.86);
      Animated.spring(tilePopAnim, { toValue: 1, friction: 5, tension: 160, useNativeDriver: true }).start();

      const nextPicked = [...pickedOrder, idx];
      setPickedOrder(nextPicked);
      totalTargetsRef.current += 1;
      onScoreDelta((75 + level * 5) * mult);
      onFeedback(mult > 1 ? `SYNC ${mult}X COMBO!` : 'NODE RESTORED', true);

      if (nextPicked.length === roundData.expectedOrder.length) {
        if (mode === 'survival') {
          const nextWave = wave + 1;
          setWave(nextWave);
          onFeedback(`WAVE ${wave} CLEARED! ADVANCING…`, true);
          const t = setTimeout(() => startRound('survival', nextWave), 650);
          timerRefs.current.push(t);
        } else if (wave < config.waves) {
          const nextWave = wave + 1;
          setWave(nextWave);
          onFeedback(`WAVE ${wave}/${config.waves} CLEARED!`, true);
          const t = setTimeout(() => startRound(mode, nextWave), 650);
          timerRefs.current.push(t);
        } else {
          const total = Math.max(1, totalTargetsRef.current);
          const acc = Math.max(45, Math.round((total / (total + mistakesRef.current)) * 100));
          const t = setTimeout(() => onComplete(acc), 400);
          timerRefs.current.push(t);
        }
      }
    } else {
      soundEngine.playMismatch();
      setCombo(0);
      setWrongTile(idx);
      setTimeout(() => setWrongTile(null), 400);
      mistakesRef.current += 1;
      onMistake();

      const hitDistractor = roundData.distractors.includes(idx);
      onFeedback(hitDistractor ? 'DISTRACTOR TRAP TRIGGERED!' : 'INCORRECT COORDINATE', false);

      if (mode === 'survival') {
        const nextLives = survivalLives - 1;
        setSurvivalLives(nextLives);
        if (nextLives <= 0) {
          const total = Math.max(1, totalTargetsRef.current);
          const acc = Math.max(40, Math.round((total / (total + mistakesRef.current)) * 100));
          const t = setTimeout(() => onComplete(acc), 450);
          timerRefs.current.push(t);
        }
      }
    }
  };

  const cellSize = config.gridSize >= 6 ? 46 : config.gridSize === 5 ? 54 : 66;
  const spinDeg = gridRotateAnim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '90deg'] });
  const barWidth = countdownAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

  return (
    <View style={styles.wrap}>
      {/* Mode Selector Strip */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.modeRow}>
        {MATRIX_MODES.map(m => {
          const active = mode === m.id;
          return (
            <TouchableOpacity
              key={m.id}
              style={[styles.modePill, active && styles.modePillActive]}
              onPress={() => {
                soundEngine.playButton();
                setMode(m.id);
              }}>
              <Text style={[styles.modeText, active && styles.modeTextActive]}>{m.label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Chamber Status & Progress */}
      <View style={styles.statusRow}>
        <View style={styles.badge}>
          <Text style={styles.badgeLbl}>
            {config.isBossLevel ? '★ ' : ''}
            {config.title.toUpperCase()} · {config.gridSize}×{config.gridSize}
          </Text>
        </View>
        {config.waves > 1 && (
          <View style={styles.badge}>
            <Text style={styles.badgeLbl}>WAVE {wave}/{config.waves}</Text>
          </View>
        )}
        {mode === 'survival' && (
          <View style={[styles.badge, { borderColor: COLORS.danger }]}>
            <Text style={[styles.badgeLbl, { color: COLORS.danger }]}>
              {'♥ '.repeat(survivalLives)}{'♡ '.repeat(3 - survivalLives)}
            </Text>
          </View>
        )}
        {combo >= 2 && (
          <View style={[styles.badge, { borderColor: COLORS.volt }]}>
            <Text style={[styles.badgeLbl, { color: COLORS.volt }]}>
              {Math.min(4, 1 + Math.floor(combo / 3))}X COMBO
            </Text>
          </View>
        )}
      </View>

      {/* Instruction + Countdown Bar */}
      <View style={styles.promptBox}>
        <Text style={styles.promptText}>
          {phase === 'memorize'
            ? mode === 'reverse'
              ? 'MEMORIZE SEQUENCE — RECALL BACKWARD!'
              : config.rotateAfterMemorize
                ? 'MEMORIZE — GRID WILL ROTATE 90° CW!'
                : 'MEMORIZE ILLUMINATED CHAMBER TILES…'
            : phase === 'rotating'
              ? 'ROTATING CHAMBER 90° CLOCKWISE…'
              : mode === 'reverse'
                ? `RECALL IN REVERSE ORDER [${pickedOrder.length}/${roundData.expectedOrder.length}]`
                : mode === 'sequence'
                  ? `TAP IN ACTIVATION ORDER [${pickedOrder.length}/${roundData.expectedOrder.length}]`
                  : `RESTORE PATTERN [${pickedOrder.length}/${roundData.expectedOrder.length}]`}
        </Text>
        {phase === 'memorize' && (
          <View style={styles.countdownTrack}>
            <Animated.View style={[styles.countdownFill, { width: barWidth }]} />
          </View>
        )}
      </View>

      {/* Progress Dots */}
      <View style={styles.dotsRow}>
        {roundData.expectedOrder.map((_, i) => (
          <View key={i} style={[styles.dot, i < pickedOrder.length && styles.dotFilled]} />
        ))}
      </View>

      {/* Interactive Chamber Grid */}
      <Animated.View
        style={[
          styles.grid,
          {
            width: config.gridSize * (cellSize + 10),
            transform: [{ rotate: spinDeg }, { scale: tilePopAnim }],
          },
        ]}>
        {Array.from({ length: config.gridSize * config.gridSize }, (_, idx) => {
          const isMemorize = phase === 'memorize';
          const targetIdxInSeq = roundData.targets.indexOf(idx);
          const isTargetDuringMem = isMemorize && targetIdxInSeq !== -1;
          const isSeqHighlighted =
            (mode === 'sequence' || mode === 'reverse') ? targetIdxInSeq === seqFlashIdx : isTargetDuringMem;
          const isDistractor = isMemorize && roundData.distractors.includes(idx);
          const isPicked = pickedOrder.includes(idx);
          const isWrong = wrongTile === idx;

          const tileColor = roundData.tileColors[idx] || COLORS.primary;
          const lit = isTargetDuringMem || isPicked;

          return (
            <TouchableOpacity
              key={idx}
              activeOpacity={0.85}
              disabled={phase !== 'play' || isPicked}
              onPress={() => handleTileTap(idx)}
              style={[
                styles.tile,
                { width: cellSize, height: cellSize },
                lit && {
                  backgroundColor: isSeqHighlighted || isPicked ? tileColor : `${tileColor}25`,
                  borderColor: tileColor,
                  borderBottomColor: tileColor,
                },
                isDistractor && styles.tileDistractor,
                isWrong && styles.tileWrong,
              ]}>
              {isPicked ? (
                <NeuralGlyph symbol="💎" size={Math.round(cellSize * 0.44)} color="#FFFFFF" />
              ) : isTargetDuringMem ? (
                (mode === 'sequence' || mode === 'reverse') ? (
                  <Text style={[styles.seqNum, isSeqHighlighted && { color: '#FFFFFF' }]}>
                    {targetIdxInSeq + 1}
                  </Text>
                ) : (
                  <NeuralGlyph symbol="💠" size={Math.round(cellSize * 0.42)} color="#FFFFFF" />
                )
              ) : isDistractor ? (
                <Text style={styles.distractorX}>×</Text>
              ) : (
                <Text style={styles.tileIndex}>{idx + 1}</Text>
              )}
            </TouchableOpacity>
          );
        })}
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 12, width: '100%' },
  modeRow: { gap: 8, paddingVertical: 2 },
  modePill: {
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  modePillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  modeText: { ...TYPE.micro, fontSize: 10, color: COLORS.textSecondary },
  modeTextActive: { color: '#FFFFFF', fontWeight: '900' },
  statusRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  badge: {
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeLbl: { ...TYPE.micro, fontSize: 10, color: COLORS.textPrimary },
  promptBox: { width: '100%', maxWidth: 380, alignItems: 'center', gap: 6 },
  promptText: { ...TYPE.micro, fontSize: 11, color: COLORS.primary, textAlign: 'center' },
  countdownTrack: {
    width: '100%',
    height: 6,
    borderRadius: 3,
    backgroundColor: '#E2E8F0',
    overflow: 'hidden',
  },
  countdownFill: {
    height: '100%',
    backgroundColor: COLORS.cyan,
    borderRadius: 3,
  },
  dotsRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', justifyContent: 'center' },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#CBD5E1',
  },
  dotFilled: {
    backgroundColor: COLORS.success,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'center',
    paddingVertical: 6,
  },
  tile: {
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderBottomWidth: 4,
    borderColor: COLORS.border,
    borderBottomColor: '#CBD5E1',
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileDistractor: {
    backgroundColor: '#FEF3C7',
    borderColor: COLORS.volt,
    borderBottomColor: '#D97706',
  },
  tileWrong: {
    backgroundColor: '#FFE4E6',
    borderColor: COLORS.danger,
    borderBottomColor: '#BE123C',
  },
  tileIndex: { ...TYPE.mono, fontSize: 11, color: COLORS.textMuted, fontWeight: '700' },
  seqNum: { ...TYPE.mono, fontSize: 17, fontWeight: '900', color: COLORS.textPrimary },
  distractorX: { ...TYPE.mono, fontSize: 18, fontWeight: '900', color: '#D97706' },
});

export default MemoryMatrixGame;
