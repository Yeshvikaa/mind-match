import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import NeuralGlyph from '../../components/NeuralGlyph';
import { COLORS, RADIUS, TYPE } from '../../theme';
import { soundEngine } from '../../utils/soundEngine';
import { LabPlayProps } from '../memory/MemoryLabGame';

const rotate3x3CW = (idx: number) => {
  const r = Math.floor(idx / 3);
  const c = idx % 3;
  return c * 3 + (2 - r);
};

const HybridLabGame: React.FC<LabPlayProps> = ({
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
  const [stage, setStage] = useState<'memorize' | 'interlude' | 'play'>('memorize');
  const [gauntletStep, setGauntletStep] = useState(1);

  // Memory + Logic
  const [nums, setNums] = useState<number[]>([2, 4, 6]);
  const [shiftAns, setShiftAns] = useState(8);

  // Spatial + Memory (3x3 rotated 90 CW)
  const [origCells, setOrigCells] = useState<number[]>([0, 1, 3]);
  const [rotTargets, setRotTargets] = useState<number[]>([2, 5, 1]);
  const [rotPicked, setRotPicked] = useState<number[]>([]);

  // Number + Strategy
  const [nodeChoices, setNodeChoices] = useState<Array<{ expr: string; val: number; best: boolean }>>([]);

  // Attention + Memory
  const [attnTargets, setAttnTargets] = useState<number[]>([0, 4, 8]);
  const [attnPicked, setAttnPicked] = useState<number[]>([]);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    mistakesRef.current = 0;
    if (timerRef.current) clearTimeout(timerRef.current);

    if (gameId === 'memory_logic') {
      const start = 2 + (level % 5);
      const step = 2 + (level % 4);
      setNums([start, start + step, start + step * 2]);
      setShiftAns(start + step * 3);
      setStage('memorize');
      timerRef.current = setTimeout(() => setStage('play'), 2000);
    } else if (gameId === 'spatial_memory') {
      const c1 = Math.floor(Math.random() * 9);
      const c2 = (c1 + 2) % 9;
      const c3 = (c1 + 4) % 9;
      const orig = Array.from(new Set([c1, c2, c3]));
      const rot = orig.map(rotate3x3CW);
      setOrigCells(orig);
      setRotTargets(rot);
      setRotPicked([]);
      setStage('memorize');
      timerRef.current = setTimeout(() => setStage('play'), 2200);
    } else if (gameId === 'number_strategy') {
      const a = 4 + (level % 6);
      const b = 3 + (level % 4);
      const opts = [
        { expr: `(${a} × ${b}) + 5`, val: a * b + 5, best: false },
        { expr: `(${a} + 2) × ${b + 1}`, val: (a + 2) * (b + 1), best: false },
        { expr: `${a * 2} + ${b * 2}`, val: a * 2 + b * 2, best: false },
      ];
      const maxVal = Math.max(...opts.map(o => o.val));
      setNodeChoices(opts.map(o => ({ ...o, best: o.val === maxVal })));
    } else if (gameId === 'attention_memory') {
      const set = new Set<number>();
      while (set.size < 3) set.add(Math.floor(Math.random() * 9));
      setAttnTargets(Array.from(set));
      setAttnPicked([]);
      setStage('memorize');
      timerRef.current = setTimeout(() => setStage('interlude'), 1800);
    } else if (gameId === 'neural_gauntlet') {
      setGauntletStep(1);
    }

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [gameId, level]);

  useEffect(() => {
    if (hintSignal === 0) return;
    if (gameId === 'memory_logic') onHintText(`Sequence was ${nums.join(', ')}; next is ${shiftAns}.`);
    else if (gameId === 'spatial_memory') onHintText(`Rotated coordinates: ${rotTargets.map(x => x + 1).join(', ')}.`);
    else if (gameId === 'number_strategy') onHintText('Evaluate each expression and pick the largest yield.');
    else if (gameId === 'attention_memory') onHintText(`Original targets were cells ${attnTargets.map(x => x + 1).join(', ')}.`);
    else if (gameId === 'neural_gauntlet') onHintText(`Stage ${gauntletStep}/5 — focus on accuracy!`);
  }, [hintSignal]); // eslint-disable-line react-hooks/exhaustive-deps

  const finish = (steps: number) => {
    const acc = Math.max(45, Math.round((steps / (steps + mistakesRef.current)) * 100));
    onComplete(acc);
  };

  if (gameId === 'memory_logic') {
    const choices = [shiftAns, shiftAns + 2, shiftAns - 1, shiftAns + 4].sort((a, b) => a - b);
    return (
      <View style={styles.center}>
        <Text style={styles.prompt}>
          {stage === 'memorize'
            ? 'MEMORIZE THE SEQUENCE…'
            : 'DEDUCE & SELECT THE NEXT TERM IN THE REMEMBERED SEQUENCE'}
        </Text>
        {stage === 'memorize' ? (
          <View style={styles.rowGap}>
            {nums.map((n, i) => (
              <View key={i} style={styles.box}>
                <Text style={styles.numText}>{n}</Text>
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.rowGap}>
            {choices.map(ch => (
              <TouchableOpacity
                key={ch}
                style={styles.choiceBtn}
                onPress={() => {
                  if (ch === shiftAns) {
                    soundEngine.playMatch(3);
                    onScoreDelta(200);
                    onFeedback('MEMORY + LOGIC SYNTHESIZED', true);
                    finish(1);
                  } else {
                    soundEngine.playMismatch();
                    mistakesRef.current += 1;
                    onMistake();
                    onFeedback('INCORRECT NEXT TERM', false);
                  }
                }}>
                <Text style={styles.numText}>{ch}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>
    );
  }

  if (gameId === 'spatial_memory') {
    return (
      <View style={styles.center}>
        <Text style={styles.prompt}>
          {stage === 'memorize'
            ? 'MEMORIZE CELLS — BOARD WILL ROTATE 90° CLOCKWISE'
            : `TAP ROTATED POSITIONS [${rotPicked.length}/${rotTargets.length}]`}
        </Text>
        <View style={styles.grid3x3}>
          {Array.from({ length: 9 }, (_, idx) => {
            const lit =
              (stage === 'memorize' && origCells.includes(idx)) ||
              (stage === 'play' && rotPicked.includes(idx));
            return (
              <TouchableOpacity
                key={idx}
                disabled={stage !== 'play' || rotPicked.includes(idx)}
                style={[styles.cell, lit && styles.cellLit]}
                onPress={() => {
                  if (rotTargets.includes(idx)) {
                    soundEngine.playMatch(2);
                    const next = [...rotPicked, idx];
                    setRotPicked(next);
                    onScoreDelta(100);
                    if (next.length === rotTargets.length) finish(rotTargets.length);
                  } else {
                    soundEngine.playMismatch();
                    mistakesRef.current += 1;
                    onMistake();
                    onFeedback('ROTATION MISMATCH', false);
                  }
                }}>
                <Text style={styles.cellNum}>{idx + 1}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    );
  }

  if (gameId === 'number_strategy') {
    return (
      <View style={styles.center}>
        <Text style={styles.prompt}>COMPUTE & SELECT THE HIGHEST-YIELD ROUTE</Text>
        <View style={styles.colGap}>
          {nodeChoices.map((n, i) => (
            <TouchableOpacity
              key={i}
              style={styles.routeBtn}
              onPress={() => {
                if (n.best) {
                  soundEngine.playMatch(3);
                  onScoreDelta(210);
                  onFeedback(`OPTIMAL YIELD (${n.val}) SELECTED!`, true);
                  finish(1);
                } else {
                  soundEngine.playMismatch();
                  mistakesRef.current += 1;
                  onMistake();
                  onFeedback(`SUBOPTIMAL (${n.val}) — CHECK OTHER BRANCHES`, false);
                }
              }}>
              <Text style={styles.routeText}>{n.expr}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    );
  }

  if (gameId === 'attention_memory') {
    return (
      <View style={styles.center}>
        <Text style={styles.prompt}>
          {stage === 'memorize'
            ? 'MEMORIZE HIGHLIGHTED CELLS…'
            : stage === 'interlude'
              ? 'DISTRACTION FILTER: TAP THE LIME BUTTON TO CONTINUE'
              : `RESTORE ORIGINAL CELLS [${attnPicked.length}/${attnTargets.length}]`}
        </Text>
        {stage === 'interlude' ? (
          <View style={styles.rowGap}>
            <TouchableOpacity
              style={[styles.choiceBtn, { borderColor: COLORS.danger }]}
              onPress={() => {
                soundEngine.playMismatch();
                mistakesRef.current += 1;
                onMistake();
              }}>
              <Text style={[styles.numText, { color: COLORS.danger, fontSize: 13 }]}>CRIMSON</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.choiceBtn, { borderColor: COLORS.primary }]}
              onPress={() => {
                soundEngine.playMatch(2);
                setStage('play');
              }}>
              <Text style={[styles.numText, { color: COLORS.primary, fontSize: 13 }]}>LIME</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.grid3x3}>
            {Array.from({ length: 9 }, (_, idx) => {
              const lit =
                (stage === 'memorize' && attnTargets.includes(idx)) ||
                (stage === 'play' && attnPicked.includes(idx));
              return (
                <TouchableOpacity
                  key={idx}
                  disabled={stage !== 'play' || attnPicked.includes(idx)}
                  style={[styles.cell, lit && styles.cellLit]}
                  onPress={() => {
                    if (attnTargets.includes(idx)) {
                      soundEngine.playMatch(2);
                      const next = [...attnPicked, idx];
                      setAttnPicked(next);
                      onScoreDelta(100);
                      if (next.length === attnTargets.length) finish(attnTargets.length);
                    } else {
                      soundEngine.playMismatch();
                      mistakesRef.current += 1;
                      onMistake();
                    }
                  }}>
                  <Text style={styles.cellNum}>{idx + 1}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>
    );
  }

  // Neural Gauntlet: 5 consecutive rapid multi-domain stages
  const stages = [
    { domain: 'STAGE 1/5 · MEMORY', q: 'Which glyph represents Quantum Neural Core?', ans: '💎', opts: ['💎', '⚡', '🌀'] },
    { domain: 'STAGE 2/5 · LOGIC', q: 'Next in sequence: 3, 6, 12, 24, ?', ans: '48', opts: ['36', '48', '52'] },
    { domain: 'STAGE 3/5 · SPATIAL', q: 'Rotate North (↑) 90° Clockwise -> ?', ans: 'EAST →', opts: ['WEST ←', 'EAST →', 'SOUTH ↓'] },
    { domain: 'STAGE 4/5 · NUMBER', q: '(7 × 4) - 4 = ?', ans: '24', opts: ['22', '24', '28'] },
    { domain: 'STAGE 5/5 · STRATEGY', q: 'Optimal Hanoi moves for 3 disks?', ans: '7', opts: ['5', '7', '9'] },
  ];
  const cur = stages[gauntletStep - 1];

  return (
    <View style={styles.center}>
      <Text style={styles.prompt}>{cur.domain}</Text>
      <Text style={styles.gauntletQ}>{cur.q}</Text>
      <View style={styles.rowGap}>
        {cur.opts.map(opt => (
          <TouchableOpacity
            key={opt}
            style={styles.choiceBtn}
            onPress={() => {
              if (opt === cur.ans) {
                soundEngine.playMatch(gauntletStep);
                onScoreDelta(120);
                onFeedback('STAGE CLEARED', true);
                if (gauntletStep >= 5) finish(5);
                else setGauntletStep(s => s + 1);
              } else {
                soundEngine.playMismatch();
                mistakesRef.current += 1;
                onMistake();
                onFeedback('GAUNTLET ERROR', false);
              }
            }}>
            {['💎', '⚡', '🌀'].includes(opt) ? (
              <NeuralGlyph symbol={opt} size={26} color={COLORS.primary} />
            ) : (
              <Text style={styles.numText}>{opt}</Text>
            )}
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  center: { alignItems: 'center', gap: 16, width: '100%' },
  prompt: { ...TYPE.micro, color: '#0D9488', textAlign: 'center', fontSize: 12 },
  rowGap: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' },
  colGap: { width: '100%', maxWidth: 380, gap: 10 },
  box: {
    width: 60,
    height: 60,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: '#0D9488',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  choiceBtn: {
    minWidth: 82,
    height: 60,
    paddingHorizontal: 14,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.borderHighlight,
    backgroundColor: COLORS.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numText: { ...TYPE.mono, color: COLORS.textPrimary, fontSize: 18, fontWeight: '900' },
  grid3x3: { flexDirection: 'row', flexWrap: 'wrap', width: 210, gap: 8 },
  cell: {
    width: 64,
    height: 64,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellLit: { borderColor: '#0D9488', backgroundColor: 'rgba(13, 148, 136, 0.16)' },
  cellNum: { ...TYPE.mono, color: COLORS.textMuted, fontSize: 12 },
  routeBtn: {
    padding: 16,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.borderHighlight,
    backgroundColor: COLORS.surfaceElevated,
    alignItems: 'center',
  },
  routeText: { ...TYPE.mono, color: COLORS.textPrimary, fontSize: 16, fontWeight: '900' },
  gauntletQ: { color: COLORS.textPrimary, fontSize: 16, fontWeight: '800', textAlign: 'center' },
});

export default HybridLabGame;
