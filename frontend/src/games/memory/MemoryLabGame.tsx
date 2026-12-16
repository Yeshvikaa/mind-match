import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import NeuralGlyph from '../../components/NeuralGlyph';
import MemoryMatrixGame from './MemoryMatrix/MemoryMatrixGame';
import { COLORS, RADIUS, TYPE } from '../../theme';
import { soundEngine } from '../../utils/soundEngine';

const GLYPHS = ['🧠', '⚡', '🔮', '💎', '🌀', '🧬', '👁️', '🛡️'];

export interface LabPlayProps {
  gameId: string;
  level: number;
  hintSignal: number;
  onScoreDelta: (delta: number) => void;
  onMistake: () => void;
  onHintText: (text: string) => void;
  onFeedback: (text: string, ok: boolean) => void;
  onComplete: (accuracy: number) => void;
}

const MemoryLabGame: React.FC<LabPlayProps> = ({
  gameId,
  level,
  hintSignal,
  onScoreDelta,
  onMistake,
  onHintText,
  onFeedback,
  onComplete,
}) => {
  const [stage, setStage] = useState<'memorize' | 'blackout' | 'play'>('memorize');
  const [gridSize, setGridSize] = useState(4);
  const [targets, setTargets] = useState<number[]>([]);
  const [picked, setPicked] = useState<number[]>([]);

  // Sequence Recall
  const [seq, setSeq] = useState<string[]>([]);
  const [seqIdx, setSeqIdx] = useState(0);

  // Vanishing Objects
  const [initialSet, setInitialSet] = useState<string[]>([]);
  const [remainingSet, setRemainingSet] = useState<string[]>([]);
  const [vanished, setVanished] = useState<string[]>([]);
  const [pickedVanished, setPickedVanished] = useState<string[]>([]);

  // Location Memory
  const [locMap, setLocMap] = useState<Record<number, string>>({});
  const [locQueue, setLocQueue] = useState<Array<{ sym: string; cell: number }>>([]);
  const [locStep, setLocStep] = useState(0);

  // Double Recall
  const [streamA, setStreamA] = useState<string[]>([]);
  const [streamB, setStreamB] = useState<string[]>([]);
  const [probes, setProbes] = useState<Array<{ prompt: string; answer: string; choices: string[] }>>([]);
  const [probeIdx, setProbeIdx] = useState(0);

  const mistakesRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    mistakesRef.current = 0;
    if (timerRef.current) clearTimeout(timerRef.current);

    if (gameId === 'memory_matrix') {
      const sz = level <= 5 ? 3 : level <= 15 ? 4 : level <= 25 ? 5 : 6;
      const count = Math.min(sz * sz - 2, 3 + Math.floor(level / 3));
      const set = new Set<number>();
      while (set.size < count) {
        set.add(Math.floor(Math.random() * sz * sz));
      }
      setGridSize(sz);
      setTargets(Array.from(set));
      setPicked([]);
      setStage('memorize');
      timerRef.current = setTimeout(() => setStage('play'), Math.max(1200, 2400 - level * 35));
    } else if (gameId === 'sequence_recall') {
      const len = Math.min(10, 4 + Math.floor(level / 4));
      const next = Array.from({ length: len }, () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)]);
      setSeq(next);
      setSeqIdx(0);
      setStage('memorize');
      timerRef.current = setTimeout(() => setStage('play'), Math.max(1500, len * 420));
    } else if (gameId === 'vanishing_objects') {
      const total = Math.min(8, 4 + Math.floor(level / 5));
      const missCount = level >= 12 ? 2 : 1;
      const shuffled = [...GLYPHS].sort(() => Math.random() - 0.5).slice(0, total);
      const missing = shuffled.slice(0, missCount);
      const kept = shuffled.slice(missCount).sort(() => Math.random() - 0.5);
      setInitialSet(shuffled);
      setVanished(missing);
      setRemainingSet(kept);
      setPickedVanished([]);
      setStage('memorize');
      timerRef.current = setTimeout(() => {
        setStage('blackout');
        timerRef.current = setTimeout(() => setStage('play'), 650);
      }, 2200);
    } else if (gameId === 'location_memory') {
      const sz = level <= 10 ? 3 : 4;
      const count = Math.min(6, 3 + Math.floor(level / 6));
      const cells = new Set<number>();
      while (cells.size < count) {
        cells.add(Math.floor(Math.random() * sz * sz));
      }
      const cellArr = Array.from(cells);
      const syms = [...GLYPHS].sort(() => Math.random() - 0.5).slice(0, count);
      const map: Record<number, string> = {};
      const queue: Array<{ sym: string; cell: number }> = [];
      cellArr.forEach((c, i) => {
        map[c] = syms[i];
        queue.push({ sym: syms[i], cell: c });
      });
      setGridSize(sz);
      setLocMap(map);
      setLocQueue(queue.sort(() => Math.random() - 0.5));
      setLocStep(0);
      setPicked([]);
      setStage('memorize');
      timerRef.current = setTimeout(() => setStage('play'), 2400);
    } else if (gameId === 'double_recall') {
      const len = level >= 12 ? 4 : 3;
      const sA = [...GLYPHS].sort(() => Math.random() - 0.5).slice(0, len);
      const sB = [...GLYPHS].sort(() => Math.random() - 0.5).slice(0, len);
      setStreamA(sA);
      setStreamB(sB);
      const posA = Math.floor(Math.random() * len);
      const posB = Math.floor(Math.random() * len);
      const pList = [
        {
          prompt: `Which glyph was #${posA + 1} in STREAM ALPHA?`,
          answer: sA[posA],
          choices: [...new Set([sA[posA], ...GLYPHS.slice(0, 4)])].slice(0, 4),
        },
        {
          prompt: `Which glyph was #${posB + 1} in STREAM BETA?`,
          answer: sB[posB],
          choices: [...new Set([sB[posB], ...GLYPHS.slice(2, 6)])].slice(0, 4),
        },
      ];
      setProbes(pList);
      setProbeIdx(0);
      setStage('memorize');
      timerRef.current = setTimeout(() => setStage('play'), 2600);
    }

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [gameId, level]);

  useEffect(() => {
    if (hintSignal === 0) return;
    if (gameId === 'memory_matrix') {
      const next = targets.find(t => !picked.includes(t));
      if (next !== undefined) {
        onHintText(`Coordinate #${next + 1} is an active target cell.`);
      }
    } else if (gameId === 'sequence_recall') {
      onHintText(`Next glyph in sequence is position #${seqIdx + 1}: ${seq[seqIdx]}`);
    } else if (gameId === 'vanishing_objects') {
      const next = vanished.find(v => !pickedVanished.includes(v));
      if (next) onHintText(`Look for glyph ${next} among the vanished items.`);
    } else if (gameId === 'location_memory' && locQueue[locStep]) {
      onHintText(`Target glyph was anchored at cell #${locQueue[locStep].cell + 1}.`);
    } else if (gameId === 'double_recall' && probes[probeIdx]) {
      onHintText(`Recall carefully: target is ${probes[probeIdx].answer}.`);
    }
  }, [hintSignal]); // eslint-disable-line react-hooks/exhaustive-deps

  const finishWithAccuracy = (totalSteps: number) => {
    const acc = Math.max(40, Math.round((totalSteps / (totalSteps + mistakesRef.current)) * 100));
    onComplete(acc);
  };

  if (gameId === 'memory_matrix') {
    return (
      <MemoryMatrixGame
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

  if (gameId === 'sequence_recall') {
    return (
      <View style={styles.center}>
        <Text style={styles.prompt}>
          {stage === 'memorize' ? 'OBSERVE SEQUENCE ORDER…' : `REPLAY SEQUENCE [${seqIdx}/${seq.length}]`}
        </Text>
        <View style={styles.seqRow}>
          {seq.map((s, idx) => {
            const visible = stage === 'memorize' || idx < seqIdx;
            return (
              <View key={idx} style={[styles.seqBox, visible && styles.seqBoxActive]}>
                {visible ? (
                  <NeuralGlyph symbol={s} size={24} color={COLORS.cyan} />
                ) : (
                  <Text style={styles.cellNum}>{idx + 1}</Text>
                )}
              </View>
            );
          })}
        </View>
        <View style={styles.padGrid}>
          {GLYPHS.map(sym => (
            <TouchableOpacity
              key={sym}
              disabled={stage !== 'play'}
              style={[styles.padBtn, stage !== 'play' && styles.disabled]}
              onPress={() => {
                if (sym === seq[seqIdx]) {
                  soundEngine.playMatch(2);
                  const next = seqIdx + 1;
                  setSeqIdx(next);
                  onScoreDelta(75 + level * 5);
                  onFeedback('SEQUENCE MATCH', true);
                  if (next === seq.length) {
                    finishWithAccuracy(seq.length);
                  }
                } else {
                  soundEngine.playMismatch();
                  mistakesRef.current += 1;
                  onMistake();
                  onFeedback('WRONG GLYPH ORDER', false);
                }
              }}>
              <NeuralGlyph symbol={sym} size={28} color={COLORS.textPrimary} />
            </TouchableOpacity>
          ))}
        </View>
      </View>
    );
  }

  if (gameId === 'vanishing_objects') {
    const shown = stage === 'memorize' ? initialSet : stage === 'blackout' ? [] : remainingSet;
    return (
      <View style={styles.center}>
        <Text style={styles.prompt}>
          {stage === 'memorize'
            ? 'SCAN ALL CHAMBER OBJECTS…'
            : stage === 'blackout'
              ? 'NEURAL BLACKOUT…'
              : `IDENTIFY ${vanished.length} VANISHED OBJECT(S) [${pickedVanished.length}/${vanished.length}]`}
        </Text>
        <View style={styles.chamberBox}>
          {stage === 'blackout' ? (
            <Text style={styles.blackoutText}>SIGNAL INTERRUPTED</Text>
          ) : (
            shown.map((sym, idx) => (
              <View key={idx} style={styles.chamberTile}>
                <NeuralGlyph symbol={sym} size={30} color={COLORS.cyan} />
              </View>
            ))
          )}
        </View>
        {stage === 'play' && (
          <View style={styles.padGrid}>
            {GLYPHS.map(sym => {
              const already = pickedVanished.includes(sym);
              return (
                <TouchableOpacity
                  key={sym}
                  disabled={already}
                  style={[styles.padBtn, already && styles.cellLit]}
                  onPress={() => {
                    if (vanished.includes(sym)) {
                      soundEngine.playMatch(2);
                      const next = [...pickedVanished, sym];
                      setPickedVanished(next);
                      onScoreDelta(110);
                      onFeedback('VANISHED OBJECT IDENTIFIED', true);
                      if (next.length === vanished.length) {
                        finishWithAccuracy(vanished.length);
                      }
                    } else {
                      soundEngine.playMismatch();
                      mistakesRef.current += 1;
                      onMistake();
                      onFeedback('STILL PRESENT OR ABSENT AT START', false);
                    }
                  }}>
                  <NeuralGlyph symbol={sym} size={26} color={already ? COLORS.primary : COLORS.textPrimary} />
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>
    );
  }

  if (gameId === 'location_memory') {
    const targetItem = locQueue[locStep];
    return (
      <View style={styles.center}>
        {stage === 'memorize' ? (
          <Text style={styles.prompt}>MEMORIZE EACH GLYPH COORDINATE…</Text>
        ) : (
          <View style={styles.targetBanner}>
            <Text style={styles.prompt}>TAP ORIGINAL LOCATION FOR:</Text>
            {targetItem && <NeuralGlyph symbol={targetItem.sym} size={28} color={COLORS.volt} />}
          </View>
        )}
        <View style={[styles.grid, { width: gridSize * 72 }]}>
          {Array.from({ length: gridSize * gridSize }, (_, idx) => {
            const anchored = locMap[idx];
            const found = picked.includes(idx);
            const showGlyph = (stage === 'memorize' && anchored) || found;
            return (
              <TouchableOpacity
                key={idx}
                disabled={stage !== 'play' || found}
                onPress={() => {
                  if (targetItem && idx === targetItem.cell) {
                    soundEngine.playMatch(2);
                    const nextPicked = [...picked, idx];
                    setPicked(nextPicked);
                    onScoreDelta(100);
                    onFeedback('COORDINATE LOCKED', true);
                    if (locStep + 1 >= locQueue.length) {
                      finishWithAccuracy(locQueue.length);
                    } else {
                      setLocStep(locStep + 1);
                    }
                  } else {
                    soundEngine.playMismatch();
                    mistakesRef.current += 1;
                    onMistake();
                    onFeedback('WRONG CELL COORDINATE', false);
                  }
                }}
                style={[styles.cell, { width: 64, height: 64 }, showGlyph && styles.cellLit]}>
                {showGlyph && anchored ? (
                  <NeuralGlyph symbol={anchored} size={28} color={found ? COLORS.primary : COLORS.cyan} />
                ) : (
                  <Text style={styles.cellNum}>{idx + 1}</Text>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    );
  }

  // Double Recall
  const activeProbe = probes[probeIdx];
  return (
    <View style={styles.center}>
      {stage === 'memorize' ? (
        <View style={styles.streamsWrap}>
          <View style={styles.streamCard}>
            <Text style={[TYPE.micro, { color: COLORS.cyan }]}>STREAM ALPHA</Text>
            <View style={styles.seqRow}>
              {streamA.map((s, i) => (
                <View key={i} style={styles.seqBoxActive}>
                  <NeuralGlyph symbol={s} size={24} color={COLORS.cyan} />
                </View>
              ))}
            </View>
          </View>
          <View style={styles.streamCard}>
            <Text style={[TYPE.micro, { color: COLORS.pink }]}>STREAM BETA</Text>
            <View style={styles.seqRow}>
              {streamB.map((s, i) => (
                <View key={i} style={styles.seqBoxActive}>
                  <NeuralGlyph symbol={s} size={24} color={COLORS.pink} />
                </View>
              ))}
            </View>
          </View>
        </View>
      ) : activeProbe ? (
        <View style={styles.center}>
          <Text style={styles.prompt}>{activeProbe.prompt}</Text>
          <View style={styles.padGrid}>
            {activeProbe.choices.map((ch, idx) => (
              <TouchableOpacity
                key={idx}
                style={styles.padBtn}
                onPress={() => {
                  if (ch === activeProbe.answer) {
                    soundEngine.playMatch(2);
                    onScoreDelta(120);
                    onFeedback('STREAM RECALL VERIFIED', true);
                    if (probeIdx + 1 >= probes.length) {
                      finishWithAccuracy(probes.length);
                    } else {
                      setProbeIdx(probeIdx + 1);
                    }
                  } else {
                    soundEngine.playMismatch();
                    mistakesRef.current += 1;
                    onMistake();
                    onFeedback('INCORRECT STREAM ITEM', false);
                  }
                }}>
                <NeuralGlyph symbol={ch} size={28} color={COLORS.textPrimary} />
              </TouchableOpacity>
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  center: { alignItems: 'center', gap: 16, width: '100%' },
  prompt: { ...TYPE.micro, color: COLORS.cyan, textAlign: 'center', fontSize: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  cell: {
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellLit: {
    borderColor: COLORS.cyan,
    backgroundColor: 'rgba(0, 229, 255, 0.16)',
  },
  cellNum: { ...TYPE.mono, color: COLORS.textMuted, fontSize: 11 },
  seqRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  seqBox: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  seqBoxActive: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.cyan,
    backgroundColor: 'rgba(0, 229, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  padGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center', maxWidth: 320 },
  padBtn: {
    width: 70,
    height: 64,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.borderHighlight,
    backgroundColor: COLORS.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: { opacity: 0.4 },
  chamberBox: {
    minHeight: 110,
    width: '100%',
    maxWidth: 420,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chamberTile: {
    width: 56,
    height: 56,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.cyan,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  blackoutText: { ...TYPE.micro, color: COLORS.danger, letterSpacing: 2 },
  targetBanner: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  streamsWrap: { width: '100%', maxWidth: 420, gap: 12 },
  streamCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: 14,
    gap: 10,
    alignItems: 'center',
  },
});

export default MemoryLabGame;
