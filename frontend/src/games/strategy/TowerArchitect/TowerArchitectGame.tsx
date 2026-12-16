import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated, Platform, ScrollView } from 'react-native';
import { COLORS, RADIUS, TYPE } from '../../../theme';
import { soundEngine } from '../../../utils/soundEngine';
import { LabPlayProps } from '../../memory/MemoryLabGame';
import {
  TOWER_MODES,
  TowerMode,
  TowerPuzzleSpec,
  getTowerPuzzle,
  validateTowerMove,
  computeBeamTorque,
} from './towerEngine';

const MAT_CAP: Record<'steel' | 'truss' | 'cable', number> = {
  steel: 3,
  truss: 2,
  cable: 1,
};

const TowerArchitectGame: React.FC<LabPlayProps> = ({
  gameId,
  level,
  hintSignal,
  onScoreDelta,
  onMistake,
  onHintText,
  onFeedback,
  onComplete,
}) => {
  const defaultMode: TowerMode =
    gameId === 'resource_manager'
      ? 'resource_planner'
      : gameId === 'path_optimizer'
        ? 'minimum_path'
        : 'tower_of_moves';

  const [mode, setMode] = useState<TowerMode>(defaultMode);
  const [spec, setSpec] = useState<TowerPuzzleSpec>(() => getTowerPuzzle(level, defaultMode));

  // 1. Tower of Moves state
  const [towers, setTowers] = useState<number[][]>([[3, 2, 1], [], []]);
  const [towerHistory, setTowerHistory] = useState<number[][][]>([]);
  const [selectedTower, setSelectedTower] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);

  // 2. Balance Master state (4 beam slots: -2, -1, +1, +2)
  const [beamSlots, setBeamSlots] = useState<Array<number | null>>([null, null, null, null]);
  const [selectedWeightIdx, setSelectedWeightIdx] = useState<number | null>(null);
  const [usedWeightIndices, setUsedWeightIndices] = useState<number[]>([]);

  // 3. Bridge Builder state (4 spans)
  const [bridgeSpans, setBridgeSpans] = useState<Array<'steel' | 'truss' | 'cable' | null>>([null, null, null, null]);
  const [selectedMat, setSelectedMat] = useState<'steel' | 'truss' | 'cable' | null>(null);

  // 4. Resource Planner state
  const [allocs, setAllocs] = useState([0, 0, 0]);

  // 5. Minimum Path state
  const [pathNode, setPathNode] = useState<'S' | 'A' | 'B' | 'C' | 'D' | 'E'>('S');
  const [pathCost, setPathCost] = useState(0);

  // 6. Structure Rescue state
  const [rescueSlots, setRescueSlots] = useState<Array<string | null>>(['BASE', null, null]);
  const [selectedPiece, setSelectedPiece] = useState<string | null>(null);

  const mistakesRef = useRef(0);
  const stackSpring = useRef(new Animated.Value(1)).current;
  const beamTilt = useRef(new Animated.Value(0)).current;

  const resetPuzzle = (targetMode: TowerMode) => {
    const p = getTowerPuzzle(level, targetMode);
    setSpec(p);
    const initDisks = Array.from({ length: p.diskCount }, (_, i) => p.diskCount - i);
    setTowers([initDisks, [], []]);
    setTowerHistory([]);
    setSelectedTower(null);
    setMoves(0);

    setBeamSlots([null, null, null, null]);
    setSelectedWeightIdx(null);
    setUsedWeightIndices([]);

    setBridgeSpans([null, null, null, null]);
    setSelectedMat(null);

    setAllocs([0, 0, 0]);
    setPathNode('S');
    setPathCost(0);

    setRescueSlots(['BASE', null, null]);
    setSelectedPiece(null);
  };

  useEffect(() => {
    setMode(defaultMode);
  }, [defaultMode]);

  useEffect(() => {
    mistakesRef.current = 0;
    resetPuzzle(mode);
  }, [level, mode]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (hintSignal > 0) {
      onHintText(spec.hint);
    }
  }, [hintSignal]); // eslint-disable-line react-hooks/exhaustive-deps

  const torque = computeBeamTorque(beamSlots);
  useEffect(() => {
    const targetTilt = Math.max(-14, Math.min(14, torque.netTorque * 2.5));
    Animated.spring(beamTilt, {
      toValue: targetTilt,
      friction: 6,
      tension: 120,
      useNativeDriver: true,
    }).start();
  }, [torque.netTorque, beamTilt]);

  const moveBlock = (fromIdx: number, toIdx: number) => {
    const check = validateTowerMove(towers, fromIdx, toIdx);
    if (!check.valid) {
      soundEngine.playMismatch();
      mistakesRef.current += 1;
      onMistake();
      onFeedback(check.reason || 'ILLEGAL MOVE', false);
      setSelectedTower(null);
      return;
    }

    soundEngine.playFlip();
    stackSpring.setValue(0.92);
    Animated.spring(stackSpring, { toValue: 1, friction: 5, tension: 150, useNativeDriver: true }).start();

    setTowerHistory(h => [...h, towers.map(t => [...t])]);
    const disk = towers[fromIdx][towers[fromIdx].length - 1];
    const next = towers.map((t, i) =>
      i === fromIdx ? t.slice(0, -1) : i === toIdx ? [...t, disk] : t,
    );
    const nm = moves + 1;
    setTowers(next);
    setMoves(nm);
    setSelectedTower(null);
    onScoreDelta(25);

    if (next[spec.targetTowerIdx].length === spec.diskCount) {
      soundEngine.playMatch(3);
      const effBonus = Math.max(0, (spec.optimalMoves + 4 - nm) * 15);
      onScoreDelta(140 + effBonus);
      onFeedback(`STRUCTURE COMPLETED IN ${nm} MOVES (OPTIMAL ${spec.optimalMoves})!`, true);
      const effAcc = Math.min(100, Math.max(55, Math.round((spec.optimalMoves / nm) * 100)));
      setTimeout(() => onComplete(effAcc), 450);
    }
  };

  const beamRotate = beamTilt.interpolate({
    inputRange: [-15, 15],
    outputRange: ['-15deg', '15deg'],
  });

  return (
    <View style={styles.wrap}>
      {/* 6 Mode Selector */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.modeRow}>
        {TOWER_MODES.map(m => {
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

      {/* MODE 1: TOWER OF MOVES */}
      {mode === 'tower_of_moves' && (
        <View style={styles.section}>
          <View style={styles.topStats}>
            <Text style={styles.prompt}>
              TARGET: TOWER {['A', 'B', 'C'][spec.targetTowerIdx]} · MOVES {moves} (OPTIMAL {spec.optimalMoves})
            </Text>
            <View style={styles.rowGap}>
              {towerHistory.length > 0 && (
                <TouchableOpacity
                  style={styles.miniCtrl}
                  onPress={() => {
                    const prev = towerHistory[towerHistory.length - 1];
                    setTowerHistory(h => h.slice(0, -1));
                    setTowers(prev);
                    setSelectedTower(null);
                  }}>
                  <Text style={styles.miniCtrlText}>↶ UNDO</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity style={styles.miniCtrl} onPress={() => resetPuzzle('tower_of_moves')}>
                <Text style={styles.miniCtrlText}>RESET</Text>
              </TouchableOpacity>
            </View>
          </View>

          <Animated.View style={[styles.hanoiRow, { transform: [{ scale: stackSpring }] }]}>
            {towers.map((stack, tIdx) => {
              const isTarget = tIdx === spec.targetTowerIdx;
              const isSel = selectedTower === tIdx;
              const webDropProps: any =
                Platform.OS === 'web'
                  ? {
                      onDragOver: (e: any) => e.preventDefault(),
                      onDrop: (e: any) => {
                        e.preventDefault();
                        const fromStr = e.dataTransfer?.getData('text/plain');
                        const fromIdx = Number(fromStr);
                        if (!Number.isNaN(fromIdx)) moveBlock(fromIdx, tIdx);
                      },
                    }
                  : {};
              const topDisk = stack[stack.length - 1];

              return (
                <View key={tIdx} style={styles.flex1} {...webDropProps}>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    style={[
                      styles.towerCol,
                      isTarget && styles.towerTarget,
                      isSel && styles.towerActive,
                    ]}
                    onPress={() => {
                      if (selectedTower === null) {
                        if (stack.length === 0) return;
                        soundEngine.playButton();
                        setSelectedTower(tIdx);
                      } else if (selectedTower === tIdx) {
                        setSelectedTower(null);
                      } else {
                        moveBlock(selectedTower, tIdx);
                      }
                    }}>
                    <View style={styles.towerStack}>
                      {[...stack].reverse().map((d, dIdx) => {
                        const isTop = dIdx === 0;
                        const webDrag: any =
                          Platform.OS === 'web' && isTop
                            ? {
                                draggable: true,
                                onDragStart: (e: any) => e.dataTransfer?.setData('text/plain', String(tIdx)),
                              }
                            : {};
                        return (
                          <View
                            key={d}
                            {...webDrag}
                            style={[
                              styles.disk,
                              {
                                width: 32 + d * 17,
                                backgroundColor: d % 2 === 0 ? COLORS.cyan : COLORS.primary,
                              },
                            ]}>
                            <Text style={styles.diskText}>{d}</Text>
                          </View>
                        );
                      })}
                    </View>
                    <Text style={[styles.towerLbl, isTarget && { color: COLORS.success }]}>
                      {['A', 'B', 'C'][tIdx]} {isTarget ? '★' : ''} {topDisk ? '' : ''}
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            })}
          </Animated.View>
        </View>
      )}

      {/* MODE 2: BALANCE MASTER (Explicit Torque Physics) */}
      {mode === 'balance_master' && (
        <View style={styles.section}>
          <Text style={styles.prompt}>
            BALANCE BEAM WITH ≥ {spec.requiredPlaced} WEIGHTS (L-TORQUE {torque.leftTorque} vs R-TORQUE {torque.rightTorque})
          </Text>
          <Animated.View style={[styles.beamRow, { transform: [{ rotate: beamRotate }] }]}>
            {[-2, -1, 1, 2].map((pos, idx) => {
              const w = beamSlots[idx];
              return (
                <TouchableOpacity
                  key={pos}
                  style={[styles.beamSlot, w !== null && styles.beamSlotFilled]}
                  onPress={() => {
                    if (w !== null) {
                      // Remove placed weight
                      soundEngine.playFlip();
                      setBeamSlots(prev => prev.map((x, i) => (i === idx ? null : x)));
                      setUsedWeightIndices(prev => {
                        const matchIdx = spec.availableWeights.findIndex(
                          (aw, wi) => aw === w && prev.includes(wi),
                        );
                        return matchIdx >= 0 ? prev.filter(wi => wi !== matchIdx) : prev;
                      });
                    } else if (selectedWeightIdx !== null) {
                      soundEngine.playFlip();
                      const val = spec.availableWeights[selectedWeightIdx];
                      setBeamSlots(prev => prev.map((x, i) => (i === idx ? val : x)));
                      setUsedWeightIndices(prev => [...prev, selectedWeightIdx]);
                      setSelectedWeightIdx(null);
                    }
                  }}>
                  <Text style={styles.posLbl}>{pos > 0 ? `+${pos}` : pos}</Text>
                  <Text style={styles.weightVal}>{w !== null ? `${w}kg` : '—'}</Text>
                </TouchableOpacity>
              );
            })}
          </Animated.View>
          <View style={styles.fulcrum} />

          <View style={styles.rowGap}>
            {spec.availableWeights.map((w, idx) => {
              const used = usedWeightIndices.includes(idx);
              const active = selectedWeightIdx === idx;
              return (
                <TouchableOpacity
                  key={idx}
                  disabled={used}
                  style={[styles.weightBtn, active && styles.weightBtnActive, used && styles.disabled]}
                  onPress={() => setSelectedWeightIdx(active ? null : idx)}>
                  <Text style={[styles.weightBtnText, active && { color: '#FFFFFF' }]}>{w} kg</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity
            style={styles.verifyBtn}
            onPress={() => {
              if (torque.isBalanced && torque.placedCount >= spec.requiredPlaced) {
                soundEngine.playMatch(3);
                onScoreDelta(200);
                onFeedback('STATIC EQUILIBRIUM ACHIEVED!', true);
                setTimeout(() => onComplete(100), 400);
              } else {
                soundEngine.playMismatch();
                mistakesRef.current += 1;
                onMistake();
                onFeedback(
                  torque.placedCount < spec.requiredPlaced
                    ? `Place at least ${spec.requiredPlaced} weights!`
                    : `Torque imbalance: Left ${torque.leftTorque} ≠ Right ${torque.rightTorque}`,
                  false,
                );
              }
            }}>
            <Text style={styles.verifyText}>LOCK EQUILIBRIUM →</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* MODE 3: BRIDGE BUILDER */}
      {mode === 'bridge_builder' && (
        <View style={styles.section}>
          <Text style={styles.prompt}>REINFORCE ALL 4 SPANS TO SUPPORT VEHICLE LOADS</Text>
          <View style={styles.rowGap}>
            {spec.spanLoads.map((load, idx) => {
              const mat = bridgeSpans[idx];
              const cap = mat ? MAT_CAP[mat] : 0;
              const ok = cap >= load;
              return (
                <TouchableOpacity
                  key={idx}
                  style={[styles.spanCard, ok && styles.spanOk]}
                  onPress={() => {
                    if (!selectedMat) return;
                    soundEngine.playFlip();
                    setBridgeSpans(prev => prev.map((x, i) => (i === idx ? selectedMat : x)));
                  }}>
                  <Text style={styles.posLbl}>LOAD {load}</Text>
                  <Text style={styles.weightVal}>{mat ? mat.toUpperCase() : 'GAP'}</Text>
                  <Text style={[styles.capText, { color: ok ? COLORS.success : COLORS.danger }]}>
                    CAP {cap}/{load}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <View style={styles.rowGap}>
            {(['steel', 'truss', 'cable'] as const).map(m => {
              const usedCount = bridgeSpans.filter(x => x === m).length;
              const left = spec.materialStock[m] - usedCount;
              const active = selectedMat === m;
              return (
                <TouchableOpacity
                  key={m}
                  disabled={left <= 0}
                  style={[styles.weightBtn, active && styles.weightBtnActive, left <= 0 && styles.disabled]}
                  onPress={() => setSelectedMat(active ? null : m)}>
                  <Text style={[styles.weightBtnText, active && { color: '#FFFFFF' }]}>
                    {m.toUpperCase()} (C{MAT_CAP[m]}) · {left}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <TouchableOpacity
            style={styles.verifyBtn}
            onPress={() => {
              const allOk = spec.spanLoads.every((load, i) => {
                const m = bridgeSpans[i];
                return m ? MAT_CAP[m] >= load : false;
              });
              if (allOk) {
                soundEngine.playMatch(3);
                onScoreDelta(200);
                onFeedback('BRIDGE LOAD-TEST PASSED!', true);
                setTimeout(() => onComplete(100), 400);
              } else {
                soundEngine.playMismatch();
                mistakesRef.current += 1;
                onMistake();
                onFeedback('BRIDGE COLLAPSE — CHECK SPAN CAPACITIES!', false);
              }
            }}>
            <Text style={styles.verifyText}>RUN LOAD TEST →</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* MODE 4: RESOURCE PLANNER */}
      {mode === 'resource_planner' && (
        <View style={styles.section}>
          <Text style={styles.prompt}>
            BUDGET REMAINING: {spec.budget - (allocs[0] + allocs[1] + allocs[2])}
          </Text>
          <View style={styles.colList}>
            {['FOUNDATION', 'CORE', 'SPIRE'].map((name, idx) => (
              <View key={name} style={styles.resRow}>
                <View style={styles.flex1}>
                  <Text style={styles.resTitle}>{name}</Text>
                  <Text style={styles.resSub}>
                    REQ {spec.zoneDemands[idx]} · ALLOC {allocs[idx]}
                  </Text>
                </View>
                <View style={styles.rowGap}>
                  <TouchableOpacity
                    style={styles.stepBtn}
                    onPress={() => allocs[idx] > 0 && setAllocs(a => a.map((v, i) => (i === idx ? v - 1 : v)))}>
                    <Text style={styles.stepTxt}>-</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.stepBtn}
                    onPress={() =>
                      spec.budget - (allocs[0] + allocs[1] + allocs[2]) > 0 &&
                      setAllocs(a => a.map((v, i) => (i === idx ? v + 1 : v)))
                    }>
                    <Text style={styles.stepTxt}>+</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
          <TouchableOpacity
            style={styles.verifyBtn}
            onPress={() => {
              if (allocs.every((a, i) => a >= spec.zoneDemands[i])) {
                soundEngine.playMatch(3);
                onScoreDelta(190);
                onFeedback('RESOURCES OPTIMIZED!', true);
                setTimeout(() => onComplete(100), 400);
              } else {
                soundEngine.playMismatch();
                mistakesRef.current += 1;
                onMistake();
                onFeedback('ZONE DEMANDS NOT MET', false);
              }
            }}>
            <Text style={styles.verifyText}>AUTHORIZE BUILD →</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* MODE 5: MINIMUM PATH */}
      {mode === 'minimum_path' && (
        <View style={styles.section}>
          <Text style={styles.prompt}>
            NODE: {pathNode} · ENERGY USED: {pathCost} (OPTIMAL ≤ {spec.optimalBudget})
          </Text>
          <View style={styles.colList}>
            {(
              {
                S: [{ to: 'A', cost: 2 }, { to: 'B', cost: 5 }],
                A: [{ to: 'C', cost: 3 }, { to: 'D', cost: 6 }],
                B: [{ to: 'C', cost: 2 }, { to: 'D', cost: 4 }],
                C: [{ to: 'E', cost: 4 }],
                D: [{ to: 'E', cost: 2 }],
                E: [],
              } as Record<string, Array<{ to: 'A' | 'B' | 'C' | 'D' | 'E'; cost: number }>>
            )[pathNode].map(edge => (
              <TouchableOpacity
                key={edge.to}
                style={styles.pathBtn}
                onPress={() => {
                  const nc = pathCost + edge.cost;
                  setPathCost(nc);
                  setPathNode(edge.to);
                  if (edge.to === 'E') {
                    if (nc <= spec.optimalBudget) {
                      soundEngine.playMatch(3);
                      onScoreDelta(210);
                      onFeedback(`OPTIMAL PATH (${nc} ENERGY)!`, true);
                      setTimeout(() => onComplete(100), 400);
                    } else {
                      soundEngine.playMismatch();
                      mistakesRef.current += 1;
                      onMistake();
                      onFeedback(`USED ${nc} ENERGY (> ${spec.optimalBudget}). RETRY!`, false);
                      setPathNode('S');
                      setPathCost(0);
                    }
                  }
                }}>
                <Text style={styles.resTitle}>ADVANCE TO {edge.to === 'E' ? 'SUMMIT' : `NODE ${edge.to}`}</Text>
                <Text style={styles.capText}>+{edge.cost} ENERGY</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {/* MODE 6: STRUCTURE RESCUE */}
      {mode === 'structure_rescue' && (
        <View style={styles.section}>
          <Text style={styles.prompt}>REBUILD DAMAGED SPIRE ABOVE LOCKED BASE</Text>
          <View style={styles.rescueCol}>
            {[2, 1, 0].map(slotIdx => {
              const val = rescueSlots[slotIdx];
              const locked = slotIdx === 0;
              return (
                <TouchableOpacity
                  key={slotIdx}
                  disabled={locked}
                  style={[styles.rescueSlot, locked && styles.rescueLocked, val && !locked && styles.rescueFilled]}
                  onPress={() => {
                    if (!selectedPiece) return;
                    soundEngine.playFlip();
                    setRescueSlots(prev => prev.map((x, i) => (i === slotIdx ? selectedPiece : x)));
                    setSelectedPiece(null);
                  }}>
                  <Text style={styles.resTitle}>
                    {locked ? '🔒 BASE (LOCKED)' : val || `EMPTY TIER ${slotIdx + 1}`}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <View style={styles.rowGap}>
            {['CORE', 'SPIRE'].map(piece => (
              <TouchableOpacity
                key={piece}
                style={[styles.weightBtn, selectedPiece === piece && styles.weightBtnActive]}
                onPress={() => setSelectedPiece(piece)}>
                <Text style={[styles.weightBtnText, selectedPiece === piece && { color: '#FFFFFF' }]}>{piece}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <TouchableOpacity
            style={styles.verifyBtn}
            onPress={() => {
              if (rescueSlots[1] === 'CORE' && rescueSlots[2] === 'SPIRE') {
                soundEngine.playMatch(3);
                onScoreDelta(180);
                onFeedback('SPIRE STRUCTURE RESTORED!', true);
                setTimeout(() => onComplete(100), 400);
              } else {
                soundEngine.playMismatch();
                mistakesRef.current += 1;
                onMistake();
                onFeedback('INCORRECT TIER ORDER (BASE -> CORE -> SPIRE)', false);
              }
            }}>
            <Text style={styles.verifyText}>VERIFY STRUCTURE →</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 12, width: '100%' },
  flex1: { flex: 1 },
  modeRow: { gap: 8, paddingVertical: 2 },
  modePill: {
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  modePillActive: { backgroundColor: '#2563EB', borderColor: '#2563EB' },
  modeText: { ...TYPE.micro, fontSize: 10, color: COLORS.textSecondary },
  modeTextActive: { color: '#FFFFFF', fontWeight: '900' },
  section: { alignItems: 'center', gap: 14, width: '100%' },
  topStats: { alignItems: 'center', gap: 8, width: '100%' },
  prompt: { ...TYPE.micro, fontSize: 11, color: '#2563EB', textAlign: 'center' },
  rowGap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  miniCtrl: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  miniCtrlText: { ...TYPE.mono, fontSize: 10, fontWeight: '800', color: COLORS.textSecondary },
  hanoiRow: { flexDirection: 'row', gap: 10, width: '100%', maxWidth: 460 },
  towerCol: {
    minHeight: 170,
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    borderBottomWidth: 4,
    borderColor: COLORS.border,
    borderBottomColor: '#CBD5E1',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    padding: 8,
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
  },
  towerTarget: { borderColor: COLORS.success, backgroundColor: '#ECFDF5' },
  towerActive: { borderColor: COLORS.primary, backgroundColor: '#EEF2FF' },
  towerStack: { alignItems: 'center', gap: 4 },
  disk: { height: 22, borderRadius: RADIUS.xs, alignItems: 'center', justifyContent: 'center' },
  diskText: { color: '#FFFFFF', fontSize: 11, fontWeight: '900' },
  towerLbl: { ...TYPE.micro, fontSize: 10, color: COLORS.textSecondary },
  beamRow: {
    flexDirection: 'row',
    gap: 8,
    padding: 10,
    borderRadius: RADIUS.md,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 2,
    borderColor: '#2563EB',
  },
  beamSlot: {
    width: 64,
    height: 62,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  beamSlotFilled: { borderColor: '#2563EB', backgroundColor: '#EFF6FF' },
  fulcrum: {
    width: 0,
    height: 0,
    borderLeftWidth: 16,
    borderRightWidth: 16,
    borderBottomWidth: 20,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: '#475569',
    marginTop: -10,
  },
  posLbl: { ...TYPE.mono, fontSize: 10, color: COLORS.textMuted, fontWeight: '800' },
  weightVal: { ...TYPE.mono, fontSize: 12, color: COLORS.textPrimary, fontWeight: '900' },
  weightBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderWidth: 1.5,
    borderBottomWidth: 3,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  weightBtnActive: { backgroundColor: '#2563EB', borderColor: '#2563EB' },
  weightBtnText: { ...TYPE.mono, fontSize: 12, fontWeight: '900', color: COLORS.textPrimary },
  disabled: { opacity: 0.35 },
  verifyBtn: {
    backgroundColor: '#2563EB',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 22,
    paddingVertical: 12,
  },
  verifyText: { color: '#FFFFFF', fontSize: 12, fontWeight: '900', letterSpacing: 0.8 },
  spanCard: {
    width: 78,
    padding: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    gap: 4,
  },
  spanOk: { borderColor: COLORS.success, backgroundColor: '#ECFDF5' },
  capText: { ...TYPE.mono, fontSize: 10, fontWeight: '900', color: COLORS.volt },
  colList: { width: '100%', maxWidth: 380, gap: 8 },
  resRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: 12,
    gap: 10,
  },
  resTitle: { color: COLORS.textPrimary, fontSize: 13, fontWeight: '800' },
  resSub: { ...TYPE.mono, fontSize: 11, color: '#2563EB', marginTop: 2 },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepTxt: { fontSize: 16, fontWeight: '900', color: COLORS.textPrimary },
  pathBtn: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderWidth: 1.5,
    borderBottomWidth: 3,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: 14,
  },
  rescueCol: { width: 200, gap: 6 },
  rescueSlot: {
    padding: 14,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
  },
  rescueLocked: { backgroundColor: '#E2E8F0', borderColor: '#94A3B8' },
  rescueFilled: { backgroundColor: '#EFF6FF', borderColor: '#2563EB' },
});

export default TowerArchitectGame;
