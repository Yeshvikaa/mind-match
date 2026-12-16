import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated, Platform, ScrollView } from 'react-native';
import { COLORS, RADIUS, TYPE } from '../../../theme';
import { soundEngine } from '../../../utils/soundEngine';
import { LabPlayProps } from '../../memory/MemoryLabGame';
import {
  REACTOR_MODES,
  ReactorMode,
  ExprToken,
  OpSymbol,
  ReactorPuzzle,
  evaluateExpression,
  buildReactorPuzzle,
} from './expressionParser';

const OP_DISPLAY: Record<OpSymbol, string> = {
  '+': '+',
  '-': '−',
  '*': '×',
  '/': '÷',
};

const NumberReactorGame: React.FC<LabPlayProps> = ({
  gameId,
  level,
  hintSignal,
  onScoreDelta,
  onMistake,
  onHintText,
  onFeedback,
  onComplete,
}) => {
  const defaultMode: ReactorMode =
    gameId === 'target_24'
      ? 'target_24'
      : gameId === 'equation_hacker'
        ? 'equation_hacker'
        : gameId === 'number_sequence'
          ? 'number_sequence'
          : gameId === 'calculation_rush'
            ? 'calculation_rush'
            : 'operator_master';

  const [mode, setMode] = useState<ReactorMode>(defaultMode);
  const [targetIdx, setTargetIdx] = useState(0);
  const [round, setRound] = useState(1);
  const [puzzle, setPuzzle] = useState<ReactorPuzzle>(() => buildReactorPuzzle(level, defaultMode, 1));
  const [tokens, setTokens] = useState<ExprToken[]>([]);
  const [usedTileIds, setUsedTileIds] = useState<number[]>([]);

  const mistakesRef = useRef(0);
  const coreScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    setMode(defaultMode);
  }, [defaultMode]);

  useEffect(() => {
    mistakesRef.current = 0;
    setTargetIdx(0);
    setRound(1);
    setTokens([]);
    setUsedTileIds([]);
    setPuzzle(buildReactorPuzzle(level, mode, 1));
  }, [level, mode]);

  useEffect(() => {
    if (hintSignal > 0) {
      onHintText(puzzle.hint);
    }
  }, [hintSignal]); // eslint-disable-line react-hooks/exhaustive-deps

  const activeTarget = puzzle.targets[targetIdx] ?? puzzle.targets[0];
  const evalRes = evaluateExpression(tokens);

  const energyPct =
    evalRes.ok && evalRes.value !== null && activeTarget !== 0
      ? Math.max(0, Math.min(100, Math.round((1 - Math.abs(activeTarget - evalRes.value) / Math.max(10, Math.abs(activeTarget))) * 100)))
      : 0;

  const isExpressionMode =
    mode === 'target_24' || mode === 'operator_master' || mode === 'reactor_balance';

  const appendToken = (tok: ExprToken) => {
    soundEngine.playFlip();
    if (tok.type === 'num' && typeof tok.tileId === 'number') {
      if (usedTileIds.includes(tok.tileId)) return;
      setUsedTileIds(prev => [...prev, tok.tileId!]);
    }
    setTokens(prev => [...prev, tok]);
  };

  const popToken = () => {
    if (tokens.length === 0) return;
    soundEngine.playButton();
    const last = tokens[tokens.length - 1];
    if (last.type === 'num' && typeof last.tileId === 'number') {
      setUsedTileIds(prev => prev.filter(id => id !== last.tileId));
    }
    setTokens(prev => prev.slice(0, -1));
  };

  const clearWorkspace = () => {
    soundEngine.playButton();
    setTokens([]);
    setUsedTileIds([]);
  };

  const igniteReactor = () => {
    if (!evalRes.ok || evalRes.value === null) {
      soundEngine.playMismatch();
      mistakesRef.current += 1;
      onMistake();
      onFeedback(evalRes.error || 'INVALID EXPRESSION', false);
      return;
    }

    if (puzzle.requireAllNumbers && usedTileIds.length < puzzle.numbers.length) {
      soundEngine.playMismatch();
      mistakesRef.current += 1;
      onMistake();
      onFeedback(`USE ALL ${puzzle.numbers.length} NUMBER BLOCKS!`, false);
      return;
    }

    if (Math.abs(evalRes.value - activeTarget) < 1e-6) {
      soundEngine.playMatch(3);
      coreScale.setValue(1.16);
      Animated.spring(coreScale, { toValue: 1, friction: 5, tension: 140, useNativeDriver: true }).start();

      const complexityBonus = tokens.filter(t => t.type === 'op').length * 20;
      onScoreDelta(160 + level * 5 + complexityBonus);

      if (targetIdx + 1 < puzzle.targets.length) {
        onFeedback(`TARGET ${activeTarget} STABILIZED! NOW HIT ${puzzle.targets[targetIdx + 1]}`, true);
        setTargetIdx(targetIdx + 1);
        setTokens([]);
        setUsedTileIds([]);
      } else {
        onFeedback(`REACTOR IGNITED: ${activeTarget} REACHED!`, true);
        const acc = Math.max(50, Math.round((1 / (1 + mistakesRef.current * 0.3)) * 100));
        setTimeout(() => onComplete(acc), 450);
      }
    } else {
      soundEngine.playMismatch();
      mistakesRef.current += 1;
      onMistake();
      onFeedback(`EXPRESSION EQUALS ${evalRes.value}, NEED ${activeTarget}`, false);
    }
  };

  const totalQuickRounds = mode === 'calculation_rush' ? 5 : 3;

  const webDropProps: any =
    Platform.OS === 'web'
      ? {
          onDragOver: (e: any) => e.preventDefault(),
          onDrop: (e: any) => {
            e.preventDefault();
            const raw = e.dataTransfer?.getData('text/plain');
            if (!raw) return;
            try {
              const parsed = JSON.parse(raw) as ExprToken;
              appendToken(parsed);
            } catch {
              // ignore
            }
          },
        }
      : {};

  return (
    <View style={styles.wrap}>
      {/* 6 Mode Selector */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.modeRow}>
        {REACTOR_MODES.map(m => {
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

      {/* Reactor Core Target & Energy Bar */}
      <Animated.View style={[styles.coreBox, { transform: [{ scale: coreScale }] }]}>
        <View style={styles.coreTop}>
          <Text style={styles.coreLabel}>
            {puzzle.targets.length > 1 ? `TARGET ${targetIdx + 1}/${puzzle.targets.length}` : 'REACTOR TARGET'}
          </Text>
          <Text style={styles.coreVal}>{activeTarget}</Text>
        </View>
        {isExpressionMode && (
          <View style={styles.energyWrap}>
            <View style={styles.energyTrack}>
              <View
                style={[
                  styles.energyFill,
                  {
                    width: `${energyPct}%`,
                    backgroundColor: energyPct === 100 ? COLORS.success : COLORS.volt,
                  },
                ]}
              />
            </View>
            <Text style={styles.energyPct}>{energyPct}% MATCH</Text>
          </View>
        )}
      </Animated.View>

      {isExpressionMode ? (
        <>
          {/* Equation Workspace (Drop Target on Web + Tap Preview) */}
          <View style={styles.workspace} {...webDropProps}>
            <Text style={styles.wsLabel}>EQUATION WORKSPACE (TAP OR DRAG BLOCKS HERE)</Text>
            <View style={styles.tokenRow}>
              {tokens.length === 0 ? (
                <Text style={styles.wsPlaceholder}>_  +  _  =  {activeTarget}</Text>
              ) : (
                tokens.map((t, i) => (
                  <View key={i} style={[styles.wsToken, t.type === 'op' && styles.wsOpToken]}>
                    <Text style={styles.wsTokenText}>
                      {t.type === 'op' ? OP_DISPLAY[t.value] : String(t.value)}
                    </Text>
                  </View>
                ))
              )}
            </View>
            <Text style={[styles.evalReadout, !evalRes.ok && { color: COLORS.textMuted }]}>
              {evalRes.ok ? `LIVE RESULT = ${evalRes.value}` : evalRes.error}
            </Text>
          </View>

          {/* Number Blocks */}
          <View style={styles.poolRow}>
            {puzzle.numbers.map((num, idx) => {
              const used = usedTileIds.includes(idx);
              const tok: ExprToken = { type: 'num', value: num, tileId: idx };
              const webDrag: any =
                Platform.OS === 'web' && !used
                  ? {
                      draggable: true,
                      onDragStart: (e: any) => e.dataTransfer?.setData('text/plain', JSON.stringify(tok)),
                    }
                  : {};
              return (
                <View key={idx} {...webDrag}>
                  <TouchableOpacity
                    disabled={used}
                    style={[styles.numTile, used && styles.disabled]}
                    onPress={() => appendToken(tok)}>
                    <Text style={styles.numText}>{num}</Text>
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>

          {/* Operator & Parenthesis Tiles */}
          <View style={styles.opRow}>
            {puzzle.allowedOps.map(op => {
              const tok: ExprToken = { type: 'op', value: op };
              const webDrag: any =
                Platform.OS === 'web'
                  ? {
                      draggable: true,
                      onDragStart: (e: any) => e.dataTransfer?.setData('text/plain', JSON.stringify(tok)),
                    }
                  : {};
              return (
                <View key={op} {...webDrag}>
                  <TouchableOpacity style={styles.opBtn} onPress={() => appendToken(tok)}>
                    <Text style={styles.opText}>{OP_DISPLAY[op]}</Text>
                  </TouchableOpacity>
                </View>
              );
            })}
            {puzzle.allowParens && (
              <>
                <TouchableOpacity style={styles.opBtn} onPress={() => appendToken({ type: 'paren', value: '(' })}>
                  <Text style={styles.opText}>(</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.opBtn} onPress={() => appendToken({ type: 'paren', value: ')' })}>
                  <Text style={styles.opText}>)</Text>
                </TouchableOpacity>
              </>
            )}
          </View>

          {/* Controls */}
          <View style={styles.actionRow}>
            <TouchableOpacity style={styles.ctrlBtn} onPress={popToken}>
              <Text style={styles.ctrlText}>⌫ UNDO</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.ctrlBtn} onPress={clearWorkspace}>
              <Text style={styles.ctrlText}>CLEAR</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.igniteBtn} onPress={igniteReactor}>
              <Text style={styles.igniteText}>IGNITE REACTOR →</Text>
            </TouchableOpacity>
          </View>
        </>
      ) : (
        /* Equation Hacker / Number Sequence / Calculation Rush */
        <View style={styles.quizWrap}>
          <Text style={styles.roundTag}>ROUND {round}/{totalQuickRounds}</Text>
          <View style={styles.exprCard}>
            <Text style={styles.exprText}>{puzzle.promptText}</Text>
          </View>
          <View style={styles.poolRow}>
            {(puzzle.choices || []).map((ch, idx) => (
              <TouchableOpacity
                key={idx}
                style={styles.numTile}
                onPress={() => {
                  if (ch === puzzle.expectedChoice) {
                    soundEngine.playMatch(round);
                    onScoreDelta(120 + level * 5);
                    onFeedback('REACTOR OUTPUT VERIFIED!', true);
                    if (round >= totalQuickRounds) {
                      const acc = Math.max(50, Math.round((totalQuickRounds / (totalQuickRounds + mistakesRef.current)) * 100));
                      setTimeout(() => onComplete(acc), 400);
                    } else {
                      const nr = round + 1;
                      setRound(nr);
                      setPuzzle(buildReactorPuzzle(level, mode, nr));
                    }
                  } else {
                    soundEngine.playMismatch();
                    mistakesRef.current += 1;
                    onMistake();
                    onFeedback('INCORRECT VALUE', false);
                  }
                }}>
                <Text style={styles.numText}>{ch}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}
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
  modePillActive: { backgroundColor: COLORS.volt, borderColor: COLORS.volt },
  modeText: { ...TYPE.micro, fontSize: 10, color: COLORS.textSecondary },
  modeTextActive: { color: '#FFFFFF', fontWeight: '900' },
  coreBox: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFFBEB',
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: COLORS.volt,
    borderRadius: RADIUS.lg,
    padding: 14,
    gap: 8,
  },
  coreTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  coreLabel: { ...TYPE.micro, fontSize: 10, color: '#B45309' },
  coreVal: { ...TYPE.display, fontSize: 34, color: COLORS.textPrimary },
  energyWrap: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  energyTrack: { flex: 1, height: 8, borderRadius: 4, backgroundColor: '#FDE68A', overflow: 'hidden' },
  energyFill: { height: '100%', borderRadius: 4 },
  energyPct: { ...TYPE.mono, fontSize: 10, fontWeight: '900', color: '#B45309' },
  workspace: {
    width: '100%',
    maxWidth: 420,
    minHeight: 98,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1.5,
    borderColor: COLORS.borderHighlight,
    borderRadius: RADIUS.lg,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  wsLabel: { ...TYPE.micro, fontSize: 9, color: COLORS.textMuted },
  wsPlaceholder: { ...TYPE.mono, fontSize: 18, color: COLORS.textMuted, fontWeight: '700' },
  tokenRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center', alignItems: 'center' },
  wsToken: {
    minWidth: 36,
    height: 36,
    paddingHorizontal: 8,
    borderRadius: RADIUS.sm,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wsOpToken: { borderColor: COLORS.volt, backgroundColor: '#FEF3C7' },
  wsTokenText: { ...TYPE.mono, fontSize: 16, fontWeight: '900', color: COLORS.textPrimary },
  evalReadout: { ...TYPE.mono, fontSize: 12, fontWeight: '900', color: COLORS.success },
  poolRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' },
  numTile: {
    minWidth: 64,
    height: 60,
    paddingHorizontal: 14,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderBottomWidth: 4,
    borderColor: COLORS.border,
    borderBottomColor: '#CBD5E1',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  numText: { ...TYPE.mono, fontSize: 22, fontWeight: '900', color: COLORS.textPrimary },
  disabled: { opacity: 0.35 },
  opRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  opBtn: {
    width: 46,
    height: 46,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderBottomWidth: 3,
    borderColor: '#FDE68A',
    borderBottomColor: '#F59E0B',
    backgroundColor: '#FFFBEB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  opText: { ...TYPE.mono, fontSize: 18, fontWeight: '900', color: '#B45309' },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, width: '100%', maxWidth: 420 },
  ctrlBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  ctrlText: { ...TYPE.micro, fontSize: 10, color: COLORS.textSecondary },
  igniteBtn: {
    flex: 1,
    minWidth: 150,
    backgroundColor: COLORS.volt,
    borderRadius: RADIUS.pill,
    paddingVertical: 12,
    alignItems: 'center',
  },
  igniteText: { color: '#FFFFFF', fontSize: 12, fontWeight: '900', letterSpacing: 0.8 },
  quizWrap: { alignItems: 'center', gap: 14, width: '100%' },
  roundTag: { ...TYPE.micro, fontSize: 11, color: COLORS.volt },
  exprCard: {
    width: '100%',
    maxWidth: 400,
    padding: 18,
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
  },
  exprText: { ...TYPE.mono, fontSize: 22, fontWeight: '900', color: COLORS.textPrimary },
});

export default NumberReactorGame;
