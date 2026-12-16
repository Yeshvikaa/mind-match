import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated, Easing, ScrollView } from 'react-native';
import NeuralGlyph from '../../../components/NeuralGlyph';
import { COLORS, RADIUS, TYPE } from '../../../theme';
import { soundEngine } from '../../../utils/soundEngine';
import { LabPlayProps } from '../../memory/MemoryLabGame';
import {
  SIGNAL_MODES,
  SignalMode,
  SignalLevelConfig,
  getSignalLevelConfig,
  generateTrackWaypoints,
} from './signalEngine';

const GLYPHS = ['🧠', '⚡', '🔮', '💎', '🌀', '🧬'];
const STROOP_COLORS = [
  { name: 'EMERALD', hex: '#10B981' },
  { name: 'SKY', hex: '#0EA5E9' },
  { name: 'AMBER', hex: '#F59E0B' },
  { name: 'CRIMSON', hex: '#F43F5E' },
];

const SignalHunterGame: React.FC<LabPlayProps> = ({
  gameId,
  level,
  hintSignal,
  onScoreDelta,
  onMistake,
  onHintText,
  onFeedback,
  onComplete,
}) => {
  const defaultMode: SignalMode =
    gameId === 'color_conflict'
      ? 'color_conflict'
      : gameId === 'focus_lock'
        ? 'target_tracker'
        : 'target_tracker';

  const [mode, setMode] = useState<SignalMode>(defaultMode);
  const [wave, setWave] = useState(1);
  const [lives, setLives] = useState(3);
  const [phase, setPhase] = useState<'lock' | 'moving' | 'pick'>('lock');
  const [cfg, setCfg] = useState<SignalLevelConfig>(() => getSignalLevelConfig(level, defaultMode, 1));
  const [targets, setTargets] = useState<number[]>([0]);
  const [picked, setPicked] = useState<number[]>([]);

  // Signal Detection mode
  const [detectGlyph, setDetectGlyph] = useState('⚡');
  const [detectHits, setDetectHits] = useState(0);
  const [detectSyms, setDetectSyms] = useState<string[]>([]);

  // Color Conflict mode
  const [stroopRound, setStroopRound] = useState(1);
  const [stroopRule, setStroopRule] = useState<'INK' | 'WORD'>('INK');
  const [stroopWord, setStroopWord] = useState(STROOP_COLORS[0]);
  const [stroopInk, setStroopInk] = useState(STROOP_COLORS[1]);

  const animPositions = useRef<Animated.ValueXY[]>(
    Array.from({ length: 9 }, () => new Animated.ValueXY({ x: 20, y: 20 })),
  ).current;

  const mistakesRef = useRef(0);
  const hitsRef = useRef(0);
  const timersRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const activeAnimRef = useRef<Animated.CompositeAnimation | null>(null);

  const clearAll = () => {
    timersRef.current.forEach(t => clearTimeout(t));
    timersRef.current = [];
    if (activeAnimRef.current) {
      activeAnimRef.current.stop();
      activeAnimRef.current = null;
    }
  };

  const spawnStroop = () => {
    const w = STROOP_COLORS[Math.floor(Math.random() * STROOP_COLORS.length)];
    const i = STROOP_COLORS[Math.floor(Math.random() * STROOP_COLORS.length)];
    setStroopWord(w);
    setStroopInk(i);
    setStroopRule(Math.random() > 0.5 ? 'INK' : 'WORD');
  };

  const startTrackingWave = useCallback(
    (targetMode: SignalMode, targetWave: number) => {
      clearAll();
      const nextCfg = getSignalLevelConfig(level, targetMode, targetWave);
      setCfg(nextCfg);
      setPicked([]);

      if (targetMode === 'color_conflict') {
        setStroopRound(1);
        spawnStroop();
        setPhase('pick');
        return;
      }

      const seed = level * 131 + targetWave * 37 + targetMode.length * 13;
      const { targetIndices, paths } = generateTrackWaypoints(nextCfg, seed, 250, 185);
      setTargets(targetIndices);

      // Set initial positions
      for (let i = 0; i < nextCfg.objectCount; i++) {
        animPositions[i].setValue(paths[i][0]);
      }

      if (targetMode === 'signal_detection') {
        const tgt = GLYPHS[level % GLYPHS.length];
        setDetectGlyph(tgt);
        setDetectHits(0);
        const syms = Array.from({ length: nextCfg.objectCount }, (_, idx) =>
          idx < 2 ? tgt : GLYPHS[(idx + level) % GLYPHS.length],
        );
        setDetectSyms(syms);
        setPhase('pick');

        const loop = Animated.loop(
          Animated.sequence(
            Array.from({ length: nextCfg.moveSteps }, (_, stepIdx) =>
              Animated.parallel(
                Array.from({ length: nextCfg.objectCount }, (__, objIdx) =>
                  Animated.timing(animPositions[objIdx], {
                    toValue: paths[objIdx][(stepIdx + 1) % paths[objIdx].length],
                    duration: nextCfg.stepMs + 260,
                    easing: Easing.inOut(Easing.sin),
                    useNativeDriver: false,
                  }),
                ),
              ),
            ),
          ),
        );
        activeAnimRef.current = loop;
        loop.start();
        return;
      }

      // Tracking / Multi-target / Stealth / Survival
      setPhase('lock');
      const startTimer = setTimeout(() => {
        setPhase('moving');
        const sequence = Animated.sequence(
          Array.from({ length: nextCfg.moveSteps }, (_, stepIdx) =>
            Animated.parallel(
              Array.from({ length: nextCfg.objectCount }, (__, objIdx) =>
                Animated.timing(animPositions[objIdx], {
                  toValue: paths[objIdx][stepIdx + 1],
                  duration: nextCfg.stepMs,
                  easing: Easing.inOut(Easing.quad),
                  useNativeDriver: false,
                }),
              ),
            ),
          ),
        );
        activeAnimRef.current = sequence;
        sequence.start(({ finished }) => {
          if (finished) {
            setPhase('pick');
          }
        });
      }, 1500);
      timersRef.current.push(startTimer);
    },
    [level, animPositions],
  );

  useEffect(() => {
    setMode(defaultMode);
  }, [defaultMode]);

  useEffect(() => {
    mistakesRef.current = 0;
    hitsRef.current = 0;
    setWave(1);
    setLives(3);
    startTrackingWave(mode, 1);
    return clearAll;
  }, [level, mode, startTrackingWave]);

  useEffect(() => {
    if (hintSignal === 0) return;
    if (mode === 'color_conflict') {
      onHintText(`Rule is ${stroopRule}: tap ${stroopRule === 'INK' ? stroopInk.name : stroopWord.name}.`);
    } else if (mode === 'signal_detection') {
      onHintText(`Tap only nodes displaying glyph ${detectGlyph}.`);
    } else {
      const nextT = targets.find(t => !picked.includes(t));
      if (nextT !== undefined) {
        onHintText(`Tracked target node is #${nextT + 1}.`);
      }
    }
  }, [hintSignal]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleNodeTap = (idx: number) => {
    if (phase !== 'pick') return;

    if (mode === 'signal_detection') {
      if (detectSyms[idx] === detectGlyph) {
        soundEngine.playMatch(2);
        const nextHits = detectHits + 1;
        setDetectHits(nextHits);
        hitsRef.current += 1;
        onScoreDelta(95 + level * 4);
        onFeedback('SIGNAL INTERCEPTED', true);
        if (nextHits >= 5) {
          clearAll();
          const acc = Math.max(45, Math.round((5 / (5 + mistakesRef.current)) * 100));
          setTimeout(() => onComplete(acc), 350);
        }
      } else {
        soundEngine.playMismatch();
        mistakesRef.current += 1;
        onMistake();
        onFeedback('DECOY SIGNAL!', false);
      }
      return;
    }

    if (picked.includes(idx)) return;
    if (targets.includes(idx)) {
      soundEngine.playMatch(2);
      const next = [...picked, idx];
      setPicked(next);
      hitsRef.current += 1;
      onScoreDelta(130 + level * 5);
      onFeedback('TARGET IDENTIFIED!', true);

      if (next.length === targets.length) {
        if (mode === 'signal_survival' && wave < 4) {
          const nw = wave + 1;
          setWave(nw);
          onFeedback(`WAVE ${wave} CLEARED!`, true);
          const t = setTimeout(() => startTrackingWave('signal_survival', nw), 650);
          timersRef.current.push(t);
        } else {
          const total = Math.max(1, hitsRef.current);
          const acc = Math.max(45, Math.round((total / (total + mistakesRef.current)) * 100));
          const t = setTimeout(() => onComplete(acc), 400);
          timersRef.current.push(t);
        }
      }
    } else {
      soundEngine.playMismatch();
      mistakesRef.current += 1;
      onMistake();
      onFeedback('WRONG NODE — KEEP TRACKING!', false);
      if (mode === 'signal_survival') {
        const nl = lives - 1;
        setLives(nl);
        if (nl <= 0) {
          const total = Math.max(1, hitsRef.current);
          const acc = Math.max(40, Math.round((total / (total + mistakesRef.current)) * 100));
          const t = setTimeout(() => onComplete(acc), 400);
          timersRef.current.push(t);
        }
      }
    }
  };

  return (
    <View style={styles.wrap}>
      {/* 6 Mode Selector */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.modeRow}>
        {SIGNAL_MODES.map(m => {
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

      {mode === 'color_conflict' ? (
        <View style={styles.centerCol}>
          <Text style={styles.prompt}>
            ROUND {stroopRound}/5 · TAP THE {stroopRule === 'INK' ? 'INK COLOR' : 'WORD MEANING'}
          </Text>
          <View style={styles.stroopCard}>
            <Text style={[styles.stroopWord, { color: stroopInk.hex }]}>{stroopWord.name}</Text>
          </View>
          <View style={styles.swatchRow}>
            {STROOP_COLORS.map(c => (
              <TouchableOpacity
                key={c.name}
                style={[styles.swatchBtn, { borderColor: c.hex }]}
                onPress={() => {
                  const expected = stroopRule === 'INK' ? stroopInk.name : stroopWord.name;
                  if (c.name === expected) {
                    soundEngine.playMatch(stroopRound);
                    onScoreDelta(100);
                    onFeedback('FOCUS MAINTAINED', true);
                    if (stroopRound >= 5) {
                      const acc = Math.max(50, Math.round((5 / (5 + mistakesRef.current)) * 100));
                      onComplete(acc);
                    } else {
                      setStroopRound(r => r + 1);
                      spawnStroop();
                    }
                  } else {
                    soundEngine.playMismatch();
                    mistakesRef.current += 1;
                    onMistake();
                    onFeedback(`RULE WAS ${stroopRule}!`, false);
                  }
                }}>
                <View style={[styles.swatchDot, { backgroundColor: c.hex }]} />
                <Text style={styles.swatchText}>{c.name}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      ) : (
        <>
          <View style={styles.statusRow}>
            {mode === 'signal_detection' ? (
              <View style={styles.detectBanner}>
                <Text style={styles.prompt}>INTERCEPT [{detectHits}/5]:</Text>
                <NeuralGlyph symbol={detectGlyph} size={22} color={COLORS.danger} />
              </View>
            ) : (
              <Text style={styles.prompt}>
                {phase === 'lock'
                  ? `LOCK ONTO ${targets.length} HIGHLIGHTED TARGET(S)…`
                  : phase === 'moving'
                    ? 'TRACKING CROSS-PATHS…'
                    : `TAP ORIGINAL TARGET(S) [${picked.length}/${targets.length}]`}
              </Text>
            )}
            {mode === 'signal_survival' && (
              <Text style={styles.livesText}>
                {'♥ '.repeat(lives)}{'♡ '.repeat(3 - lives)} · W{wave}
              </Text>
            )}
          </View>

          {/* 2D Gliding Signal Arena */}
          <View style={styles.arena}>
            {Array.from({ length: cfg.objectCount }, (_, idx) => {
              const isTarget = targets.includes(idx);
              const isFound = picked.includes(idx);
              const showLock = phase === 'lock' && isTarget;
              const isStealth = cfg.stealthEnd && phase === 'pick' && !isFound;
              const sym = mode === 'signal_detection' ? detectSyms[idx] || '⚡' : '🔮';

              return (
                <Animated.View
                  key={idx}
                  style={[
                    styles.orbWrap,
                    {
                      transform: [
                        { translateX: animPositions[idx].x },
                        { translateY: animPositions[idx].y },
                      ],
                    },
                  ]}>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    disabled={phase !== 'pick'}
                    onPress={() => handleNodeTap(idx)}
                    style={[
                      styles.orb,
                      showLock && styles.orbLocked,
                      isFound && styles.orbFound,
                      isStealth && styles.orbStealth,
                    ]}>
                    {isStealth ? (
                      <Text style={styles.stealthQ}>?</Text>
                    ) : (
                      <NeuralGlyph
                        symbol={sym}
                        size={22}
                        color={
                          showLock || isFound
                            ? COLORS.darkInk
                            : mode === 'signal_detection' && detectSyms[idx] === detectGlyph
                              ? COLORS.lime
                              : COLORS.mint
                        }
                      />
                    )}
                  </TouchableOpacity>
                </Animated.View>
              );
            })}
          </View>
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 12, width: '100%' },
  modeRow: { gap: 8, paddingVertical: 2 },
  modePill: {
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: 'rgba(255, 255, 255, 0.09)',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  modePillActive: { backgroundColor: COLORS.mint, borderColor: COLORS.mint },
  modeText: { ...TYPE.micro, fontSize: 10, color: COLORS.textSecondary },
  modeTextActive: { color: COLORS.darkInk, fontWeight: '900' },
  statusRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' },
  prompt: { ...TYPE.micro, fontSize: 11, color: COLORS.mint, textAlign: 'center' },
  livesText: { ...TYPE.mono, fontSize: 12, fontWeight: '900', color: COLORS.lime },
  detectBanner: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  arena: {
    width: 310,
    height: 245,
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    backgroundColor: 'rgba(18, 24, 20, 0.45)',
    position: 'relative',
    overflow: 'hidden',
  },
  orbWrap: { position: 'absolute', top: 0, left: 0 },
  orb: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: 'rgba(142, 240, 214, 0.45)',
    backgroundColor: 'rgba(24, 34, 30, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbLocked: {
    backgroundColor: COLORS.mint,
    borderColor: COLORS.lime,
  },
  orbFound: {
    backgroundColor: COLORS.success,
    borderColor: COLORS.lime,
  },
  orbStealth: {
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  stealthQ: { ...TYPE.mono, fontSize: 18, fontWeight: '900', color: COLORS.textPrimary },
  centerCol: { alignItems: 'center', gap: 14, width: '100%' },
  stroopCard: {
    paddingHorizontal: 32,
    paddingVertical: 18,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    backgroundColor: 'rgba(20, 26, 22, 0.55)',
  },
  stroopWord: { fontSize: 32, fontWeight: '900', letterSpacing: 2 },
  swatchRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  swatchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  swatchDot: { width: 12, height: 12, borderRadius: 6 },
  swatchText: { ...TYPE.micro, fontSize: 11, color: COLORS.textPrimary },
});

export default SignalHunterGame;
