import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import NeuralGlyph from '../../components/NeuralGlyph';
import SignalHunterGame from './SignalHunter/SignalHunterGame';
import { COLORS, RADIUS, TYPE } from '../../theme';
import { soundEngine } from '../../utils/soundEngine';
import { LabPlayProps } from '../memory/MemoryLabGame';

const GLYPHS = ['🧠', '⚡', '🔮', '💎', '🌀', '🧬'];
const STROOP_COLORS = [
  { name: 'EMERALD', hex: '#10B981' },
  { name: 'SKY', hex: '#0EA5E9' },
  { name: 'AMBER', hex: '#F59E0B' },
  { name: 'CRIMSON', hex: '#F43F5E' },
];
const DISTRACT_KEYS = ['▲', '●', '◆', '★'];

const AttentionLabGame: React.FC<LabPlayProps> = ({
  gameId,
  level,
  hintSignal,
  onScoreDelta,
  onMistake,
  onHintText,
  onFeedback,
  onComplete,
}) => {
  const mistakesRef = useRef(0);
  const stroopPop = useRef(new Animated.Value(1)).current;

  // Focus Lock
  const [lockSlots, setLockSlots] = useState<number[]>([0, 1, 2, 3]);
  const [trackedId, setTrackedId] = useState(0);
  const [lockStage, setLockStage] = useState<'show' | 'shuffling' | 'pick'>('show');

  // Color Conflict
  const [stroopRound, setStroopRound] = useState(1);
  const [stroopRule, setStroopRule] = useState<'INK' | 'WORD'>('INK');
  const [stroopWord, setStroopWord] = useState(STROOP_COLORS[0]);
  const [stroopInk, setStroopInk] = useState(STROOP_COLORS[1]);

  // Target Scanner (5x5)
  const [scanGrid, setScanGrid] = useState<string[]>([]);
  const [scanTarget, setScanTarget] = useState('🔮');
  const [scanFound, setScanFound] = useState<number[]>([]);
  const [scanNeeded, setScanNeeded] = useState<number[]>([]);

  // Distraction Control
  const [ctrlSeq, setCtrlSeq] = useState<string[]>([]);
  const [ctrlIdx, setCtrlIdx] = useState(0);
  const [decoyBanner, setDecoyBanner] = useState('');

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const spawnStroop = () => {
    const w = STROOP_COLORS[Math.floor(Math.random() * STROOP_COLORS.length)];
    const i = STROOP_COLORS[Math.floor(Math.random() * STROOP_COLORS.length)];
    setStroopWord(w);
    setStroopInk(i);
    setStroopRule(Math.random() > 0.5 ? 'INK' : 'WORD');
    stroopPop.setValue(0.8);
    Animated.spring(stroopPop, { toValue: 1, friction: 5, tension: 150, useNativeDriver: true }).start();
  };

  useEffect(() => {
    mistakesRef.current = 0;
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (timeoutRef.current) clearTimeout(timeoutRef.current);

    if (gameId === 'focus_lock') {
      const count = level >= 10 ? 5 : 4;
      const arr = Array.from({ length: count }, (_, i) => i);
      const target = Math.floor(Math.random() * count);
      setLockSlots(arr);
      setTrackedId(target);
      setLockStage('show');
      timeoutRef.current = setTimeout(() => {
        setLockStage('shuffling');
        let swaps = 0;
        const maxSwaps = 4 + Math.min(5, Math.floor(level / 4));
        intervalRef.current = setInterval(() => {
          setLockSlots(prev => {
            const copy = [...prev];
            const a = Math.floor(Math.random() * count);
            const b = (a + 1 + Math.floor(Math.random() * (count - 1))) % count;
            [copy[a], copy[b]] = [copy[b], copy[a]];
            return copy;
          });
          swaps += 1;
          if (swaps >= maxSwaps && intervalRef.current) {
            clearInterval(intervalRef.current);
            setLockStage('pick');
          }
        }, Math.max(360, 620 - level * 10));
      }, 1400);
    } else if (gameId === 'color_conflict') {
      setStroopRound(1);
      spawnStroop();
    } else if (gameId === 'target_scanner') {
      const target = GLYPHS[level % GLYPHS.length];
      const others = GLYPHS.filter(g => g !== target);
      const neededIdx = new Set<number>();
      const targetCount = 4 + (level >= 12 ? 1 : 0);
      while (neededIdx.size < targetCount) neededIdx.add(Math.floor(Math.random() * 25));
      const grid = Array.from({ length: 25 }, (_, i) =>
        neededIdx.has(i) ? target : others[Math.floor(Math.random() * others.length)],
      );
      setScanTarget(target);
      setScanGrid(grid);
      setScanNeeded(Array.from(neededIdx));
      setScanFound([]);
    } else if (gameId === 'distraction_control') {
      const len = Math.min(7, 4 + Math.floor(level / 6));
      const seq = Array.from({ length: len }, () => DISTRACT_KEYS[Math.floor(Math.random() * DISTRACT_KEYS.length)]);
      setCtrlSeq(seq);
      setCtrlIdx(0);
      const decoys = [
        'ALERT: TAP ★ IMMEDIATELY!',
        'OVERRIDE: PRESS ▲ TO CANCEL!',
        'WARNING: IGNORE ◆ DECOY!',
        'SYSTEM FLASH: TAP ● NOW!',
      ];
      setDecoyBanner(decoys[0]);
      intervalRef.current = setInterval(() => {
        setDecoyBanner(decoys[Math.floor(Math.random() * decoys.length)]);
      }, 1300);
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameId, level]);

  useEffect(() => {
    if (hintSignal === 0) return;
    if (gameId === 'focus_lock') onHintText(`Tracked orb #${trackedId} is currently at slot ${lockSlots.indexOf(trackedId) + 1}.`);
    else if (gameId === 'color_conflict') onHintText(`Rule is ${stroopRule}: tap ${stroopRule === 'INK' ? stroopInk.name : stroopWord.name}.`);
    else if (gameId === 'target_scanner') {
      const rem = scanNeeded.find(i => !scanFound.includes(i));
      if (rem !== undefined) onHintText(`Target glyph is hiding at cell #${rem + 1}.`);
    } else if (gameId === 'distraction_control') {
      onHintText(`Ignore red banner! Next real symbol is ${ctrlSeq[ctrlIdx]}.`);
    }
  }, [hintSignal]); // eslint-disable-line react-hooks/exhaustive-deps

  const finish = (steps: number) => {
    const acc = Math.max(45, Math.round((steps / (steps + mistakesRef.current)) * 100));
    onComplete(acc);
  };

  if (gameId === 'signal_hunter' || gameId === 'focus_lock') {
    return (
      <SignalHunterGame
        gameId={gameId}
        level={level}
        hintSignal={hintSignal}
        onScoreDelta={onScoreDelta}
        onMistake={onMistake}
        onHintText={onHintText}
        onFeedback={onFeedback}
        onComplete={onComplete}
      />
    );
  }

  if (gameId === 'focus_lock') {
    return (
      <View style={styles.center}>
        <Text style={styles.prompt}>
          {lockStage === 'show'
            ? 'LOCK EYES ON THE CYAN TARGET NODE…'
            : lockStage === 'shuffling'
              ? 'TRACKING SWAPS…'
              : 'TAP THE FINAL POSITION OF THE TARGET NODE'}
        </Text>
        <View style={styles.rowGap}>
          {lockSlots.map((nodeId, slotIdx) => {
            const highlighted = lockStage === 'show' && nodeId === trackedId;
            return (
              <TouchableOpacity
                key={slotIdx}
                disabled={lockStage !== 'pick'}
                style={[styles.lockNode, highlighted && styles.lockNodeLit]}
                onPress={() => {
                  if (nodeId === trackedId) {
                    soundEngine.playMatch(3);
                    onScoreDelta(170);
                    onFeedback('TARGET LOCK CONFIRMED', true);
                    finish(1);
                  } else {
                    soundEngine.playMismatch();
                    mistakesRef.current += 1;
                    onMistake();
                    onFeedback('TRACKING LOST', false);
                  }
                }}>
                <NeuralGlyph symbol="🔮" size={26} color={highlighted ? COLORS.cyan : COLORS.textPrimary} />
                <Text style={styles.slotTag}>S{slotIdx + 1}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    );
  }

  if (gameId === 'color_conflict') {
    const total = 5;
    const expectedName = stroopRule === 'INK' ? stroopInk.name : stroopWord.name;
    return (
      <View style={styles.center}>
        <Text style={styles.prompt}>
          ROUND {stroopRound}/{total} · RULE: TAP THE {stroopRule === 'INK' ? 'INK COLOR' : 'WORD MEANING'}
        </Text>
        <Animated.View style={[styles.stroopCard, { transform: [{ scale: stroopPop }] }]}>
          <Text style={[styles.stroopWord, { color: stroopInk.hex }]}>{stroopWord.name}</Text>
        </Animated.View>
        <View style={styles.rowGap}>
          {STROOP_COLORS.map(c => (
            <TouchableOpacity
              key={c.name}
              style={[styles.swatchBtn, { borderColor: c.hex }]}
              onPress={() => {
                if (c.name === expectedName) {
                  soundEngine.playMatch(stroopRound);
                  onScoreDelta(100);
                  onFeedback('CONTROL MAINTAINED', true);
                  if (stroopRound >= total) finish(total);
                  else {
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
    );
  }

  if (gameId === 'target_scanner') {
    return (
      <View style={styles.center}>
        <View style={styles.targetBanner}>
          <Text style={styles.prompt}>SCAN ALL {scanNeeded.length} TARGETS [{scanFound.length}/{scanNeeded.length}]:</Text>
          <NeuralGlyph symbol={scanTarget} size={24} color={COLORS.danger} />
        </View>
        <View style={styles.scanGrid}>
          {scanGrid.map((sym, idx) => {
            const found = scanFound.includes(idx);
            return (
              <TouchableOpacity
                key={idx}
                disabled={found}
                style={[styles.scanCell, found && styles.scanCellFound]}
                onPress={() => {
                  if (sym === scanTarget) {
                    soundEngine.playMatch(2);
                    const next = [...scanFound, idx];
                    setScanFound(next);
                    onScoreDelta(90);
                    onFeedback('TARGET TAGGED', true);
                    if (next.length === scanNeeded.length) finish(scanNeeded.length);
                  } else {
                    soundEngine.playMismatch();
                    mistakesRef.current += 1;
                    onMistake();
                    onFeedback('FALSE POSITIVE', false);
                  }
                }}>
                <NeuralGlyph symbol={sym} size={22} color={found ? COLORS.primary : COLORS.textPrimary} />
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    );
  }

  // Distraction Control
  return (
    <View style={styles.center}>
      <Text style={styles.prompt}>ENTER PRIMARY DIRECTIVE [{ctrlIdx}/{ctrlSeq.length}]</Text>
      <View style={styles.decoyBox}>
        <Text style={styles.decoyText}>{decoyBanner}</Text>
      </View>
      <View style={styles.rowGap}>
        {ctrlSeq.map((k, idx) => (
          <View key={idx} style={[styles.seqBadge, idx < ctrlIdx && styles.seqBadgeDone]}>
            <Text style={styles.seqKey}>{k}</Text>
          </View>
        ))}
      </View>
      <View style={styles.rowGap}>
        {DISTRACT_KEYS.map(k => (
          <TouchableOpacity
            key={k}
            style={styles.keyBtn}
            onPress={() => {
              if (k === ctrlSeq[ctrlIdx]) {
                soundEngine.playMatch(2);
                const next = ctrlIdx + 1;
                setCtrlIdx(next);
                onScoreDelta(90);
                onFeedback('FILTERED NOISE', true);
                if (next >= ctrlSeq.length) finish(ctrlSeq.length);
              } else {
                soundEngine.playMismatch();
                mistakesRef.current += 1;
                onMistake();
                onFeedback('DISTRACTION CAUGHT YOU!', false);
              }
            }}>
            <Text style={styles.keyText}>{k}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  center: { alignItems: 'center', gap: 14, width: '100%' },
  prompt: { ...TYPE.micro, color: COLORS.danger, textAlign: 'center', fontSize: 11 },
  targetBanner: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  fieldCanvas: {
    width: '100%',
    maxWidth: 420,
    height: 240,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    position: 'relative',
    overflow: 'hidden',
  },
  floatingNode: {
    position: 'absolute',
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: COLORS.borderHighlight,
    backgroundColor: COLORS.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowGap: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' },
  lockNode: {
    width: 64,
    height: 74,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  lockNodeLit: { borderColor: COLORS.cyan, backgroundColor: 'rgba(0, 229, 255, 0.18)' },
  slotTag: { ...TYPE.mono, fontSize: 10, color: COLORS.textMuted },
  stroopCard: {
    paddingHorizontal: 32,
    paddingVertical: 18,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  stroopWord: { fontSize: 34, fontWeight: '900', letterSpacing: 2 },
  swatchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADIUS.pill,
    borderWidth: 1.5,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  swatchDot: { width: 12, height: 12, borderRadius: 6 },
  swatchText: { ...TYPE.micro, fontSize: 11, color: COLORS.textPrimary },
  scanGrid: { flexDirection: 'row', flexWrap: 'wrap', width: 255, gap: 6 },
  scanCell: {
    width: 46,
    height: 46,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanCellFound: { borderColor: COLORS.primary, backgroundColor: 'rgba(0, 255, 163, 0.18)' },
  decoyBox: {
    backgroundColor: 'rgba(255, 71, 126, 0.16)',
    borderWidth: 1,
    borderColor: COLORS.danger,
    borderRadius: RADIUS.md,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  decoyText: { ...TYPE.micro, fontSize: 11, color: COLORS.danger },
  seqBadge: {
    width: 42,
    height: 42,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  seqBadgeDone: { borderColor: COLORS.primary, backgroundColor: 'rgba(0, 255, 163, 0.18)' },
  seqKey: { fontSize: 20, color: COLORS.textPrimary, fontWeight: '900' },
  keyBtn: {
    width: 64,
    height: 60,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.borderHighlight,
    backgroundColor: COLORS.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyText: { fontSize: 24, color: COLORS.textPrimary, fontWeight: '900' },
});

export default AttentionLabGame;
