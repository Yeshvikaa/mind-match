import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import TowerArchitectGame from './TowerArchitect/TowerArchitectGame';
import { COLORS, RADIUS, TYPE } from '../../theme';
import { soundEngine } from '../../utils/soundEngine';
import { LabPlayProps } from '../memory/MemoryLabGame';

const StrategyLabGame: React.FC<LabPlayProps> = ({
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

  // Path Optimizer
  const [pathNode, setPathNode] = useState<'S' | 'A' | 'B' | 'C' | 'D' | 'E'>('S');
  const [pathCost, setPathCost] = useState(0);
  const optimalBudget = 9;

  // Resource Manager
  const [budget, setBudget] = useState(12);
  const [allocs, setAllocs] = useState([0, 0, 0]);
  const [demands, setDemands] = useState([4, 5, 3]);

  // Escape Protocol
  const [cluesRead, setCluesRead] = useState<number[]>([]);
  const [dial, setDial] = useState([0, 0, 0]);
  const [escapeCode, setEscapeCode] = useState([4, 7, 2]);

  // Sequence Engineer
  const targetPipeline = ['SCAN', 'DECRYPT', 'BYPASS', 'EXTRACT'];
  const [poolCmds, setPoolCmds] = useState<string[]>([]);
  const [builtCmds, setBuiltCmds] = useState<string[]>([]);

  useEffect(() => {
    mistakesRef.current = 0;
    if (gameId === 'path_optimizer') {
      setPathNode('S');
      setPathCost(0);
    } else if (gameId === 'resource_manager') {
      const d = [3 + (level % 3), 4 + ((level + 1) % 3), 3 + ((level + 2) % 3)];
      setDemands(d);
      setBudget(d[0] + d[1] + d[2]);
      setAllocs([0, 0, 0]);
    } else if (gameId === 'escape_protocol') {
      const c1 = 2 + (level % 7);
      const c2 = 1 + ((level * 3) % 8);
      const c3 = (c1 + c2) % 10;
      setEscapeCode([c1, c2, c3]);
      setDial([0, 0, 0]);
      setCluesRead([]);
    } else if (gameId === 'sequence_engineer') {
      setPoolCmds([...targetPipeline].sort(() => Math.random() - 0.5));
      setBuiltCmds([]);
    }
  }, [gameId, level]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (hintSignal === 0) return;
    if (gameId === 'path_optimizer') {
      onHintText('Optimal route: S -> A (2) -> C (3) -> EXIT (4) = 9 energy.');
    } else if (gameId === 'resource_manager') {
      onHintText(`Match exact demand per sector: ${demands.join(' / ')}.`);
    } else if (gameId === 'escape_protocol') {
      onHintText(`Read all 3 clue terminals; final code is ${escapeCode.join('-')}.`);
    } else if (gameId === 'sequence_engineer') {
      onHintText(`Correct execution order: ${targetPipeline.join(' → ')}.`);
    }
  }, [hintSignal]); // eslint-disable-line react-hooks/exhaustive-deps

  const finish = (steps: number) => {
    const acc = Math.max(45, Math.round((steps / (steps + mistakesRef.current)) * 100));
    onComplete(acc);
  };

  if (gameId === 'tower_architect') {
    return (
      <TowerArchitectGame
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

  if (gameId === 'path_optimizer') {
    const EDGES: Record<string, Array<{ to: 'A' | 'B' | 'C' | 'D' | 'E'; cost: number }>> = {
      S: [
        { to: 'A', cost: 2 },
        { to: 'B', cost: 5 },
      ],
      A: [
        { to: 'C', cost: 3 },
        { to: 'D', cost: 6 },
      ],
      B: [
        { to: 'C', cost: 2 },
        { to: 'D', cost: 4 },
      ],
      C: [{ to: 'E', cost: 4 }],
      D: [{ to: 'E', cost: 2 }],
    };

    const nextEdges = EDGES[pathNode] || [];
    return (
      <View style={styles.center}>
        <Text style={styles.prompt}>
          CURRENT NODE: {pathNode} · ENERGY USED: {pathCost} (OPTIMAL ≤ {optimalBudget})
        </Text>
        <View style={styles.gateList}>
          {nextEdges.map(edge => (
            <TouchableOpacity
              key={edge.to}
              style={styles.pathBtn}
              onPress={() => {
                soundEngine.playFlip();
                const nextCost = pathCost + edge.cost;
                setPathCost(nextCost);
                setPathNode(edge.to);
                if (edge.to === 'E') {
                  if (nextCost <= optimalBudget) {
                    soundEngine.playMatch(3);
                    onScoreDelta(220);
                    onFeedback(`OPTIMAL ROUTE COMPLETE (${nextCost} ENERGY)!`, true);
                    setTimeout(() => finish(3), 400);
                  } else {
                    soundEngine.playMismatch();
                    mistakesRef.current += 1;
                    onMistake();
                    onFeedback(`USED ${nextCost} ENERGY (> ${optimalBudget}). RETRY!`, false);
                    setPathNode('S');
                    setPathCost(0);
                  }
                }
              }}>
              <Text style={styles.pathTitle}>MOVE TO {edge.to === 'E' ? 'EXIT' : `NODE ${edge.to}`}</Text>
              <Text style={styles.pathCost}>COST +{edge.cost}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <TouchableOpacity
          style={styles.resetBtn}
          onPress={() => {
            setPathNode('S');
            setPathCost(0);
          }}>
          <Text style={styles.resetText}>RESTART ROUTE</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (gameId === 'resource_manager') {
    const used = allocs[0] + allocs[1] + allocs[2];
    const remaining = budget - used;
    const allMet = allocs.every((a, i) => a >= demands[i]);

    return (
      <View style={styles.center}>
        <Text style={styles.prompt}>ALLOCATE EXACT ENERGY BUDGET · REMAINING: {remaining}</Text>
        <View style={styles.gateList}>
          {['SECTOR ALPHA', 'SECTOR BETA', 'SECTOR GAMMA'].map((name, idx) => (
            <View key={name} style={styles.resRow}>
              <View style={styles.flex1}>
                <Text style={styles.pathTitle}>{name}</Text>
                <Text style={styles.resReq}>
                  REQ: {demands[idx]} · ALLOCATED: {allocs[idx]}
                </Text>
              </View>
              <View style={styles.rowGap}>
                <TouchableOpacity
                  style={styles.stepBtn}
                  onPress={() => {
                    if (allocs[idx] > 0) {
                      soundEngine.playFlip();
                      setAllocs(prev => prev.map((v, i) => (i === idx ? v - 1 : v)));
                    }
                  }}>
                  <Text style={styles.stepText}>-</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.stepBtn}
                  onPress={() => {
                    if (remaining > 0) {
                      soundEngine.playFlip();
                      setAllocs(prev => prev.map((v, i) => (i === idx ? v + 1 : v)));
                    }
                  }}>
                  <Text style={styles.stepText}>+</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
        <TouchableOpacity
          style={styles.verifyBtn}
          onPress={() => {
            if (allMet) {
              soundEngine.playMatch(3);
              onScoreDelta(200);
              onFeedback('ALL SECTORS STABILIZED!', true);
              finish(3);
            } else {
              soundEngine.playMismatch();
              mistakesRef.current += 1;
              onMistake();
              onFeedback('ENERGY THRESHOLDS NOT MET', false);
            }
          }}>
          <Text style={styles.verifyText}>DEPLOY ENERGY SHIELD →</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (gameId === 'escape_protocol') {
    const clues = [
      `CLUE 1: First dial equals ${escapeCode[0]}.`,
      `CLUE 2: Second dial equals ${escapeCode[1]}.`,
      `CLUE 3: Third dial = (${escapeCode[0]} + ${escapeCode[1]}) mod 10.`,
    ];
    return (
      <View style={styles.center}>
        <Text style={styles.prompt}>INSPECT TERMINALS & CRACK THE 3-DIAL AIRLOCK</Text>
        <View style={styles.rowGap}>
          {clues.map((c, idx) => (
            <TouchableOpacity
              key={idx}
              style={[styles.clueBtn, cluesRead.includes(idx) && styles.clueRead]}
              onPress={() => {
                soundEngine.playButton();
                if (!cluesRead.includes(idx)) setCluesRead([...cluesRead, idx]);
                onHintText(c);
              }}>
              <Text style={styles.clueText}>TERMINAL 0{idx + 1}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <View style={styles.rowGap}>
          {dial.map((val, idx) => (
            <View key={idx} style={styles.dialBox}>
              <TouchableOpacity
                style={styles.stepBtn}
                onPress={() => {
                  soundEngine.playFlip();
                  setDial(d => d.map((x, i) => (i === idx ? (x + 1) % 10 : x)));
                }}>
                <Text style={styles.stepText}>▲</Text>
              </TouchableOpacity>
              <Text style={styles.dialVal}>{val}</Text>
              <TouchableOpacity
                style={styles.stepBtn}
                onPress={() => {
                  soundEngine.playFlip();
                  setDial(d => d.map((x, i) => (i === idx ? (x + 9) % 10 : x)));
                }}>
                <Text style={styles.stepText}>▼</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
        <TouchableOpacity
          style={styles.verifyBtn}
          onPress={() => {
            if (dial.every((v, i) => v === escapeCode[i])) {
              soundEngine.playMatch(3);
              onScoreDelta(220);
              onFeedback('AIRLOCK OVERRIDDEN — ESCAPE COMPLETE!', true);
              finish(3);
            } else {
              soundEngine.playMismatch();
              mistakesRef.current += 1;
              onMistake();
              onFeedback('INVALID CODE SEQUENCE', false);
            }
          }}>
          <Text style={styles.verifyText}>UNLOCK AIRLOCK →</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Sequence Engineer
  return (
    <View style={styles.center}>
      <Text style={styles.prompt}>TAP COMMANDS IN EXACT EXECUTION PIPELINE ORDER</Text>
      <View style={styles.rowGap}>
        {targetPipeline.map((_, idx) => (
          <View key={idx} style={[styles.pipeSlot, builtCmds[idx] && styles.pipeSlotOk]}>
            <Text style={styles.pipeText}>{builtCmds[idx] || `STEP ${idx + 1}`}</Text>
          </View>
        ))}
      </View>
      <View style={styles.rowGap}>
        {poolCmds.map(cmd => {
          const used = builtCmds.includes(cmd);
          return (
            <TouchableOpacity
              key={cmd}
              disabled={used}
              style={[styles.cmdBtn, used && styles.disabled]}
              onPress={() => {
                const expected = targetPipeline[builtCmds.length];
                if (cmd === expected) {
                  soundEngine.playMatch(2);
                  const next = [...builtCmds, cmd];
                  setBuiltCmds(next);
                  onScoreDelta(90);
                  onFeedback(`${cmd} QUEUED`, true);
                  if (next.length === targetPipeline.length) {
                    setTimeout(() => finish(targetPipeline.length), 350);
                  }
                } else {
                  soundEngine.playMismatch();
                  mistakesRef.current += 1;
                  onMistake();
                  onFeedback('OUT-OF-ORDER INSTRUCTION', false);
                }
              }}>
              <Text style={styles.cmdText}>{cmd}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  center: { alignItems: 'center', gap: 16, width: '100%' },
  flex1: { flex: 1 },
  prompt: { ...TYPE.micro, color: '#2563EB', textAlign: 'center', fontSize: 11 },
  rowGap: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' },
  hanoiRow: { flexDirection: 'row', gap: 12, width: '100%', maxWidth: 460, justifyContent: 'center' },
  towerCol: {
    flex: 1,
    minHeight: 170,
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    padding: 10,
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
  },
  towerActive: { borderColor: COLORS.primary, backgroundColor: 'rgba(0, 255, 163, 0.1)' },
  towerStack: { alignItems: 'center', gap: 4 },
  disk: { height: 22, borderRadius: RADIUS.xs, alignItems: 'center', justifyContent: 'center' },
  diskText: { color: '#FFFFFF', fontSize: 11, fontWeight: '900' },
  towerLbl: { ...TYPE.micro, fontSize: 10, color: COLORS.textSecondary },
  gateList: { width: '100%', maxWidth: 420, gap: 10 },
  pathBtn: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.borderHighlight,
    backgroundColor: COLORS.surfaceElevated,
  },
  pathTitle: { color: COLORS.textPrimary, fontSize: 13, fontWeight: '800' },
  pathCost: { ...TYPE.mono, color: COLORS.volt, fontSize: 12, fontWeight: '900' },
  resetBtn: {
    borderWidth: 1,
    borderColor: COLORS.danger,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  resetText: { ...TYPE.micro, fontSize: 10, color: COLORS.danger },
  resRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    gap: 10,
  },
  resReq: { ...TYPE.mono, color: COLORS.cyan, fontSize: 11, marginTop: 2 },
  stepBtn: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.borderHighlight,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: { color: COLORS.textPrimary, fontSize: 16, fontWeight: '900' },
  verifyBtn: {
    backgroundColor: '#2563EB',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  verifyText: { color: '#FFFFFF', fontSize: 12, fontWeight: '900', letterSpacing: 1 },
  clueBtn: {
    borderWidth: 1,
    borderColor: COLORS.volt,
    backgroundColor: 'rgba(255, 184, 0, 0.12)',
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  clueRead: { borderColor: COLORS.primary, backgroundColor: 'rgba(0, 255, 163, 0.12)' },
  clueText: { ...TYPE.micro, fontSize: 10, color: COLORS.textPrimary },
  dialBox: { alignItems: 'center', gap: 6 },
  dialVal: { ...TYPE.display, fontSize: 32, color: COLORS.textPrimary },
  pipeSlot: {
    minWidth: 78,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
  },
  pipeSlotOk: { borderColor: COLORS.primary, backgroundColor: 'rgba(0, 255, 163, 0.15)' },
  pipeText: { ...TYPE.mono, fontSize: 11, color: COLORS.textPrimary, fontWeight: '800' },
  cmdBtn: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.borderHighlight,
    backgroundColor: COLORS.surfaceElevated,
  },
  cmdText: { ...TYPE.micro, fontSize: 12, color: COLORS.textPrimary },
  disabled: { opacity: 0.35 },
});

export default StrategyLabGame;
