import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated, PanResponder, ScrollView } from 'react-native';
import NeuralGlyph from '../../../components/NeuralGlyph';
import { COLORS, RADIUS, TYPE } from '../../../theme';
import { soundEngine } from '../../../utils/soundEngine';
import { LabPlayProps } from '../../memory/MemoryLabGame';
import {
  CUBE_GLYPHS,
  CUBE_MODES,
  CubeMode,
  CubeDir,
  CubeState,
  CubePuzzle,
  rotateCubeState,
  buildCubePuzzle,
} from './cubeEngine';

const CubeExplorerGame: React.FC<LabPlayProps> = ({
  level,
  hintSignal,
  onScoreDelta,
  onMistake,
  onHintText,
  onFeedback,
  onComplete,
}) => {
  const [mode, setMode] = useState<CubeMode>('rotation_master');
  const [puzzle, setPuzzle] = useState<CubePuzzle>(() => buildCubePuzzle(level, 'rotation_master'));
  const [cube, setCube] = useState<CubeState>(() => puzzle.initialCube);
  const [history, setHistory] = useState<CubeState[]>([]);
  const [cameraTilt, setCameraTilt] = useState<{ x: number; y: number }>({ x: -16, y: 22 });
  const [memHidden, setMemHidden] = useState(false);
  const [userVoxels, setUserVoxels] = useState<number[]>(new Array(8).fill(0));

  const mistakesRef = useRef(0);
  const cubeSpring = useRef(new Animated.Value(1)).current;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadMode = (m: CubeMode) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    const p = buildCubePuzzle(level, m);
    setPuzzle(p);
    setCube(p.initialCube);
    setHistory([]);
    setMemHidden(false);
    setUserVoxels(new Array(8).fill(0));
    setCameraTilt({ x: -16, y: 22 });

    if (m === 'cube_memory' && p.memorizeMs) {
      timerRef.current = setTimeout(() => setMemHidden(true), p.memorizeMs);
    }
  };

  useEffect(() => {
    mistakesRef.current = 0;
    loadMode(mode);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [level, mode]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (hintSignal > 0) {
      onHintText(puzzle.explanation);
    }
  }, [hintSignal]); // eslint-disable-line react-hooks/exhaustive-deps

  const applyRotation = (dir: CubeDir) => {
    soundEngine.playFlip();
    cubeSpring.setValue(0.88);
    Animated.spring(cubeSpring, { toValue: 1, friction: 5, tension: 150, useNativeDriver: true }).start();
    setHistory(h => [...h, cube]);
    const next = rotateCubeState(cube, dir);
    setCube(next);

    if (
      mode === 'rotation_master' &&
      next.front === puzzle.targetFront &&
      next.top === puzzle.targetTop
    ) {
      soundEngine.playMatch(3);
      onScoreDelta(180 + level * 6);
      onFeedback(`ALIGNED! ${puzzle.explanation}`, true);
      const acc = Math.max(50, Math.round((1 / (1 + mistakesRef.current * 0.3)) * 100));
      setTimeout(() => onComplete(acc), 450);
    }
  };

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 6 || Math.abs(g.dy) > 6,
      onPanResponderMove: (_, g) => {
        setCameraTilt({
          x: Math.max(-42, Math.min(20, -16 - g.dy * 0.25)),
          y: Math.max(-55, Math.min(65, 22 + g.dx * 0.35)),
        });
      },
      onPanResponderRelease: (_, g) => {
        if (Math.abs(g.dx) > 55 && Math.abs(g.dx) > Math.abs(g.dy)) {
          applyRotation(g.dx > 0 ? 'RIGHT' : 'LEFT');
        } else if (Math.abs(g.dy) > 55) {
          applyRotation(g.dy < 0 ? 'UP' : 'DOWN');
        }
        setCameraTilt({ x: -16, y: 22 });
      },
    }),
  ).current;

  const submitAnswer = (ans: string) => {
    if (ans === puzzle.expectedAnswer) {
      soundEngine.playMatch(3);
      onScoreDelta(185 + level * 6);
      onFeedback(puzzle.explanation, true);
      const acc = Math.max(50, Math.round((1 / (1 + mistakesRef.current * 0.3)) * 100));
      setTimeout(() => onComplete(acc), 450);
    } else {
      soundEngine.playMismatch();
      mistakesRef.current += 1;
      onMistake();
      onFeedback('INCORRECT SPATIAL DEDUCTION — TRY ROTATING TO VERIFY', false);
    }
  };

  const toggleVoxel = (idx: number) => {
    soundEngine.playFlip();
    const next = userVoxels.map((v, i) => (i === idx ? (v ? 0 : 1) : v));
    setUserVoxels(next);
    if (puzzle.targetVoxels && puzzle.targetVoxels.every((v, i) => v === next[i])) {
      soundEngine.playMatch(3);
      onScoreDelta(210 + level * 6);
      onFeedback(puzzle.explanation, true);
      const acc = Math.max(55, Math.round((1 / (1 + mistakesRef.current * 0.3)) * 100));
      setTimeout(() => onComplete(acc), 450);
    }
  };

  return (
    <View style={styles.wrap}>
      {/* 6 Mode Selector */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.modeRow}>
        {CUBE_MODES.map(m => {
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

      <Text style={styles.question}>{puzzle.questionText}</Text>

      {/* SHAPE RECONSTRUCTION (2x2x2 Voxel Layers) */}
      {mode === 'shape_reconstruction' && puzzle.targetVoxels && (
        <View style={styles.voxelWrap}>
          <View style={styles.voxelCol}>
            <Text style={TYPE.micro}>TARGET (BOTTOM / TOP)</Text>
            <View style={styles.layerRow}>
              {[0, 1].map(layer => (
                <View key={layer} style={styles.layerBox}>
                  <Text style={styles.layerLbl}>L{layer + 1}</Text>
                  <View style={styles.grid2x2}>
                    {puzzle.targetVoxels!.slice(layer * 4, layer * 4 + 4).map((v, i) => (
                      <View key={i} style={[styles.vCell, v === 1 && styles.vCellTarget]} />
                    ))}
                  </View>
                </View>
              ))}
            </View>
          </View>

          <View style={styles.voxelCol}>
            <Text style={[TYPE.micro, { color: COLORS.primary }]}>YOUR 3D ASSEMBLY (TAP BLOCKS)</Text>
            <View style={styles.layerRow}>
              {[0, 1].map(layer => (
                <View key={layer} style={styles.layerBox}>
                  <Text style={styles.layerLbl}>L{layer + 1}</Text>
                  <View style={styles.grid2x2}>
                    {userVoxels.slice(layer * 4, layer * 4 + 4).map((v, i) => {
                      const idx = layer * 4 + i;
                      return (
                        <TouchableOpacity
                          key={idx}
                          style={[styles.vCell, v === 1 && styles.vCellUser]}
                          onPress={() => toggleVoxel(idx)}
                        />
                      );
                    })}
                  </View>
                </View>
              ))}
            </View>
          </View>
        </View>
      )}

      {/* SHADOW DETECTIVE */}
      {mode === 'shadow_detective' && puzzle.shadowGrid && puzzle.shadowCandidates && (
        <View style={styles.shadowWrap}>
          <View style={styles.shadowFloor}>
            <Text style={TYPE.micro}>FLOOR SHADOW</Text>
            <View style={styles.grid3x3}>
              {puzzle.shadowGrid.map((v, i) => (
                <View key={i} style={[styles.sCell, v === 1 && styles.sCellDark]} />
              ))}
            </View>
          </View>
          <View style={styles.candRow}>
            {puzzle.shadowCandidates.map((cand, idx) => (
              <TouchableOpacity
                key={idx}
                style={styles.candCard}
                onPress={() => {
                  if (cand.isMatch) {
                    soundEngine.playMatch(3);
                    onScoreDelta(180);
                    onFeedback(puzzle.explanation, true);
                    setTimeout(() => onComplete(100), 400);
                  } else {
                    soundEngine.playMismatch();
                    mistakesRef.current += 1;
                    onMistake();
                    onFeedback(`${cand.label} casts a different silhouette!`, false);
                  }
                }}>
                <Text style={styles.candTitle}>{cand.label}</Text>
                <View style={styles.grid3x3Small}>
                  {cand.footprint.map((v, i) => (
                    <View key={i} style={[styles.sCellSmall, v === 1 && styles.sCellPrism]} />
                  ))}
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {/* 3D CUBE VIEWPORT (Rotation, Hidden Face, Dim Shift, Cube Memory) */}
      {mode !== 'shape_reconstruction' && mode !== 'shadow_detective' && (
        <>
          {mode === 'rotation_master' && (
            <View style={styles.targetChip}>
              <Text style={styles.targetLbl}>TARGET FRONT:</Text>
              <NeuralGlyph symbol={puzzle.targetFront || '🧠'} size={22} color={COLORS.primary} />
              <Text style={styles.targetLbl}>· TOP:</Text>
              <NeuralGlyph symbol={puzzle.targetTop || '⚡'} size={22} color={COLORS.cyan} />
            </View>
          )}

          {/* Drag-to-Rotate 3D Cube Stage */}
          <View style={styles.viewport} {...panResponder.panHandlers}>
            <Text style={styles.dragHint}>DRAG / SWIPE OR USE SNAP CONTROLS</Text>

            <Animated.View
              style={[
                styles.cubeAssembly,
                {
                  transform: [
                    { perspective: 900 },
                    { rotateX: `${cameraTilt.x}deg` },
                    { rotateY: `${cameraTilt.y}deg` },
                    { scale: cubeSpring },
                  ],
                },
              ]}>
              {/* Lit Top Face */}
              <View style={styles.topFace}>
                <Text style={styles.faceTag}>TOP</Text>
                {memHidden ? (
                  <Text style={styles.hiddenQ}>?</Text>
                ) : (
                  <NeuralGlyph symbol={cube.top} size={22} color={COLORS.cyan} />
                )}
              </View>

              <View style={styles.midRow}>
                {/* Bright Front Face */}
                <View style={styles.frontFace}>
                  <Text style={styles.faceTag}>FRONT</Text>
                  {memHidden ? (
                    <Text style={styles.hiddenQ}>?</Text>
                  ) : (
                    <NeuralGlyph symbol={cube.front} size={46} color={COLORS.primary} />
                  )}
                </View>

                {/* Shaded Right Face */}
                <View style={styles.rightFace}>
                  <Text style={styles.faceTag}>RIGHT</Text>
                  {memHidden ? (
                    <Text style={styles.hiddenQ}>?</Text>
                  ) : (
                    <NeuralGlyph symbol={cube.right} size={24} color={COLORS.textSecondary} />
                  )}
                </View>
              </View>
            </Animated.View>

            {/* Camera Angle Presets + Undo/Reset */}
            <View style={styles.camRow}>
              <TouchableOpacity style={styles.camBtn} onPress={() => setCameraTilt({ x: -16, y: 22 })}>
                <Text style={styles.camText}>ISO</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.camBtn} onPress={() => setCameraTilt({ x: 0, y: 0 })}>
                <Text style={styles.camText}>FRONT</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.camBtn} onPress={() => setCameraTilt({ x: -34, y: 0 })}>
                <Text style={styles.camText}>TOP</Text>
              </TouchableOpacity>
              {history.length > 0 && (
                <TouchableOpacity
                  style={styles.camBtn}
                  onPress={() => {
                    const prev = history[history.length - 1];
                    setHistory(h => h.slice(0, -1));
                    setCube(prev);
                  }}>
                  <Text style={styles.camText}>UNDO</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity style={styles.camBtn} onPress={() => loadMode(mode)}>
                <Text style={styles.camText}>RESET</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Snap-to-90° Controls (enabled in rotation_master & hidden_face) */}
          {(mode === 'rotation_master' || mode === 'hidden_face') && (
            <View style={styles.snapRow}>
              <TouchableOpacity style={styles.snapBtn} onPress={() => applyRotation('LEFT')}>
                <Text style={styles.snapText}>← 90°</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.snapBtn} onPress={() => applyRotation('UP')}>
                <Text style={styles.snapText}>↑ 90°</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.snapBtn} onPress={() => applyRotation('DOWN')}>
                <Text style={styles.snapText}>↓ 90°</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.snapBtn} onPress={() => applyRotation('RIGHT')}>
                <Text style={styles.snapText}>90° →</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Answer Tray for Deduction / Memory Modes */}
          {mode !== 'rotation_master' && (
            <View style={styles.ansTray}>
              {CUBE_GLYPHS.map(sym => (
                <TouchableOpacity
                  key={sym}
                  style={styles.ansBtn}
                  onPress={() => submitAnswer(sym)}>
                  <NeuralGlyph symbol={sym} size={26} color={COLORS.textPrimary} />
                </TouchableOpacity>
              ))}
            </View>
          )}
        </>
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
  modePillActive: { backgroundColor: COLORS.success, borderColor: COLORS.success },
  modeText: { ...TYPE.micro, fontSize: 10, color: COLORS.textSecondary },
  modeTextActive: { color: '#FFFFFF', fontWeight: '900' },
  question: { color: COLORS.textPrimary, fontSize: 13, fontWeight: '800', textAlign: 'center', maxWidth: 420 },
  targetChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#EEF2FF',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  targetLbl: { ...TYPE.micro, fontSize: 10, color: COLORS.primary },
  viewport: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: 16,
    alignItems: 'center',
    gap: 12,
  },
  dragHint: { ...TYPE.micro, fontSize: 9, color: COLORS.textMuted },
  cubeAssembly: { alignItems: 'center', gap: 4, paddingVertical: 8 },
  topFace: {
    width: 104,
    height: 44,
    borderRadius: RADIUS.sm,
    borderWidth: 1.5,
    borderColor: COLORS.cyan,
    backgroundColor: '#E0F2FE',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  midRow: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  frontFace: {
    width: 108,
    height: 108,
    borderRadius: RADIUS.md,
    borderWidth: 2,
    borderBottomWidth: 5,
    borderColor: COLORS.primary,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  rightFace: {
    width: 58,
    height: 104,
    borderRadius: RADIUS.sm,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  faceTag: { ...TYPE.micro, fontSize: 8, color: COLORS.textMuted },
  hiddenQ: { ...TYPE.display, fontSize: 26, color: COLORS.primary },
  camRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' },
  camBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  camText: { ...TYPE.mono, fontSize: 10, fontWeight: '800', color: COLORS.textSecondary },
  snapRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'center' },
  snapBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderWidth: 1.5,
    borderBottomWidth: 3,
    borderColor: COLORS.border,
    borderBottomColor: '#CBD5E1',
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  snapText: { ...TYPE.mono, fontSize: 12, fontWeight: '900', color: COLORS.textPrimary },
  ansTray: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', maxWidth: 340 },
  ansBtn: {
    width: 62,
    height: 58,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderBottomWidth: 3,
    borderColor: COLORS.border,
    borderBottomColor: '#CBD5E1',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  voxelWrap: { gap: 16, width: '100%', alignItems: 'center' },
  voxelCol: { alignItems: 'center', gap: 8 },
  layerRow: { flexDirection: 'row', gap: 14 },
  layerBox: { alignItems: 'center', gap: 4, backgroundColor: 'rgba(255, 255, 255, 0.08)', padding: 10, borderRadius: RADIUS.md },
  layerLbl: { ...TYPE.mono, fontSize: 10, fontWeight: '800', color: COLORS.textMuted },
  grid2x2: { flexDirection: 'row', flexWrap: 'wrap', width: 84, gap: 6 },
  vCell: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.xs,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  vCellTarget: { backgroundColor: COLORS.cyan, borderColor: '#0284C7' },
  vCellUser: { backgroundColor: COLORS.success, borderColor: '#059669' },
  shadowWrap: { alignItems: 'center', gap: 14, width: '100%' },
  shadowFloor: { alignItems: 'center', gap: 8, backgroundColor: 'rgba(255, 255, 255, 0.08)', padding: 14, borderRadius: RADIUS.lg },
  grid3x3: { flexDirection: 'row', flexWrap: 'wrap', width: 108, gap: 4 },
  sCell: { width: 32, height: 32, borderRadius: 4, backgroundColor: '#E2E8F0' },
  sCellDark: { backgroundColor: '#0F172A' },
  candRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' },
  candCard: {
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderWidth: 1.5,
    borderBottomWidth: 3,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: 12,
  },
  candTitle: { ...TYPE.micro, fontSize: 10, color: COLORS.textPrimary },
  grid3x3Small: { flexDirection: 'row', flexWrap: 'wrap', width: 66, gap: 3 },
  sCellSmall: { width: 20, height: 20, borderRadius: 3, backgroundColor: '#F1F5F9' },
  sCellPrism: { backgroundColor: COLORS.primary },
});

export default CubeExplorerGame;
