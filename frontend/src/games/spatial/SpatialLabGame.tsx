import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import CubeExplorerGame from './CubeExplorer/CubeExplorerGame';
import { COLORS, RADIUS, TYPE } from '../../theme';
import { soundEngine } from '../../utils/soundEngine';
import { LabPlayProps } from '../memory/MemoryLabGame';

const rotateGridCW = (g: number[], size = 3) => {
  const next = new Array(size * size).fill(0);
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      next[c * size + (size - 1 - r)] = g[r * size + c];
    }
  }
  return next;
};

const SHAPES = [
  [1, 0, 0, 1, 1, 0, 0, 1, 0],
  [1, 1, 1, 0, 1, 0, 0, 0, 0],
  [1, 1, 0, 0, 1, 1, 0, 0, 0],
  [0, 1, 0, 1, 1, 1, 0, 0, 0],
];

const SpatialLabGame: React.FC<LabPlayProps> = ({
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
  const shapeBounce = useRef(new Animated.Value(1)).current;

  // Shape Rotation
  const [targetShape, setTargetShape] = useState<number[]>([]);
  const [playerShape, setPlayerShape] = useState<number[]>([]);

  // Neural Maze (5x5)
  const [mazePath, setMazePath] = useState<number[]>([]);
  const [mazeStage, setMazeStage] = useState<'show' | 'play'>('show');
  const [playerPos, setPlayerPos] = useState(0);
  const [visited, setVisited] = useState<number[]>([0]);

  // Mirror World (3 cols x 4 rows each side)
  const [mirrorSrc, setMirrorSrc] = useState<number[]>([]);
  const [mirrorUser, setMirrorUser] = useState<number[]>(new Array(12).fill(0));

  // Spatial Construction (4x4 board, 2 pieces of 2x2 / L)
  const [blueprint, setBlueprint] = useState<number[]>([]);
  const [board, setBoard] = useState<number[]>(new Array(16).fill(0));
  const [activePiece, setActivePiece] = useState<0 | 1>(0);
  const [pieceOffsets, setPieceOffsets] = useState<Array<Array<[number, number]>>>([
    [[0, 0], [0, 1], [1, 0]],
    [[0, 0], [1, 0], [1, 1]],
  ]);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    mistakesRef.current = 0;
    if (timerRef.current) clearTimeout(timerRef.current);

    if (gameId === 'shape_rotation') {
      const base = SHAPES[level % SHAPES.length];
      let target = [...base];
      const rots = 1 + (level % 3);
      for (let i = 0; i < rots; i++) target = rotateGridCW(target, 3);
      setPlayerShape(base);
      setTargetShape(target);
    } else if (gameId === 'neural_maze') {
      // Build deterministic winding path from 0 (0,0) to 24 (4,4)
      const path = [0];
      let r = 0;
      let c = 0;
      while (r < 4 || c < 4) {
        if (r < 4 && (c === 4 || Math.random() > 0.48)) {
          r += 1;
        } else if (c < 4) {
          c += 1;
        }
        path.push(r * 5 + c);
      }
      setMazePath(path);
      setPlayerPos(0);
      setVisited([0]);
      setMazeStage('show');
      timerRef.current = setTimeout(() => setMazeStage('play'), 2200);
    } else if (gameId === 'mirror_world') {
      const src = new Array(12).fill(0);
      const count = Math.min(7, 4 + Math.floor(level / 5));
      let placed = 0;
      while (placed < count) {
        const idx = Math.floor(Math.random() * 12);
        if (!src[idx]) {
          src[idx] = 1;
          placed += 1;
        }
      }
      setMirrorSrc(src);
      setMirrorUser(new Array(12).fill(0));
    } else if (gameId === 'spatial_construction') {
      const p1: Array<[number, number]> = [[0, 0], [0, 1], [1, 0]];
      const p2: Array<[number, number]> = [[0, 0], [1, 0], [1, 1]];
      const bp = new Array(16).fill(0);
      // Place p1 at (0,0) and p2 at (2,2)
      p1.forEach(([dr, dc]) => {
        bp[dr * 4 + dc] = 1;
      });
      p2.forEach(([dr, dc]) => {
        bp[(2 + dr) * 4 + (2 + dc)] = 1;
      });
      setPieceOffsets([p1, p2]);
      setBlueprint(bp);
      setBoard(new Array(16).fill(0));
      setActivePiece(0);
    }

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [gameId, level]);

  useEffect(() => {
    if (hintSignal === 0) return;
    if (gameId === 'shape_rotation') {
      onHintText('Tap Rotate 90° CW until every filled cell aligns with the target preview.');
    } else if (gameId === 'neural_maze') {
      const nextStep = mazePath.find(p => !visited.includes(p));
      if (nextStep !== undefined) onHintText(`Next safe coordinate is cell #${nextStep + 1}.`);
    } else if (gameId === 'mirror_world') {
      onHintText('Column 1 on the left reflects to Column 3 on the right!');
    } else if (gameId === 'spatial_construction') {
      onHintText('Place Piece 1 at top-left (cell 1) and Piece 2 at cell 11 (row 3, col 3).');
    }
  }, [hintSignal]); // eslint-disable-line react-hooks/exhaustive-deps

  const finish = (steps: number) => {
    const acc = Math.max(45, Math.round((steps / (steps + mistakesRef.current)) * 100));
    onComplete(acc);
  };

  if (gameId === 'cube_explorer') {
    return (
      <CubeExplorerGame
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

  if (gameId === 'shape_rotation') {
    const matches = targetShape.every((v, i) => v === playerShape[i]);
    return (
      <View style={styles.center}>
        <Text style={styles.prompt}>ROTATE YOUR SHAPE TO MATCH THE TARGET SILHOUETTE</Text>
        <View style={styles.dualGridRow}>
          <View style={styles.shapeCard}>
            <Text style={TYPE.micro}>TARGET</Text>
            <View style={styles.mini3x3}>
              {targetShape.map((v, i) => (
                <View key={i} style={[styles.miniCell, v === 1 && styles.miniCellTarget]} />
              ))}
            </View>
          </View>
          <View style={styles.shapeCard}>
            <Text style={[TYPE.micro, { color: COLORS.primary }]}>YOUR SHAPE</Text>
            <Animated.View style={[styles.mini3x3, { transform: [{ scale: shapeBounce }] }]}>
              {playerShape.map((v, i) => (
                <View key={i} style={[styles.miniCell, v === 1 && styles.miniCellPlayer]} />
              ))}
            </Animated.View>
          </View>
        </View>
        <View style={styles.rowGap}>
          <TouchableOpacity
            style={styles.dirBtn}
            onPress={() => {
              soundEngine.playFlip();
              shapeBounce.setValue(0.84);
              Animated.spring(shapeBounce, { toValue: 1, friction: 5, tension: 150, useNativeDriver: true }).start();
              setPlayerShape(s => rotateGridCW(s, 3));
            }}>
            <Text style={styles.dirText}>↻ ROTATE 90° CW</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.verifyBtn, { backgroundColor: COLORS.primary }]}
            onPress={() => {
              if (matches) {
                soundEngine.playMatch(3);
                onScoreDelta(150);
                onFeedback('ORIENTATION ALIGNED', true);
                finish(1);
              } else {
                soundEngine.playMismatch();
                mistakesRef.current += 1;
                onMistake();
                onFeedback('NOT ALIGNED YET', false);
              }
            }}>
            <Text style={styles.verifyText}>LOCK ORIENTATION →</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (gameId === 'neural_maze') {
    const movePlayer = (dr: number, dc: number) => {
      if (mazeStage !== 'play') return;
      const r = Math.floor(playerPos / 5) + dr;
      const c = (playerPos % 5) + dc;
      if (r < 0 || r >= 5 || c < 0 || c >= 5) return;
      const next = r * 5 + c;
      if (mazePath.includes(next)) {
        soundEngine.playFlip();
        setPlayerPos(next);
        if (!visited.includes(next)) setVisited(v => [...v, next]);
        onScoreDelta(30);
        if (next === 24) {
          soundEngine.playMatch(3);
          onFeedback('EXIT REACHED!', true);
          finish(mazePath.length);
        }
      } else {
        soundEngine.playMismatch();
        mistakesRef.current += 1;
        onMistake();
        onFeedback('HIDDEN WALL HIT — STAY ON SAFE ROUTE', false);
      }
    };

    return (
      <View style={styles.center}>
        <Text style={styles.prompt}>
          {mazeStage === 'show' ? 'MEMORIZE SAFE CORRIDOR TO EXIT (25)…' : 'NAVIGATE TO CELL 25 WITHOUT HITTING WALLS'}
        </Text>
        <View style={styles.mazeGrid}>
          {Array.from({ length: 25 }, (_, idx) => {
            const isPath = mazePath.includes(idx);
            const isPlayer = idx === playerPos;
            const isVis = visited.includes(idx);
            const lit = isPlayer || isVis || (mazeStage === 'show' && isPath);
            return (
              <View
                key={idx}
                style={[
                  styles.mazeCell,
                  lit && styles.mazePath,
                  isPlayer && styles.mazePlayer,
                  idx === 24 && styles.mazeExit,
                ]}>
                <Text style={styles.cellNum}>{isPlayer ? '▲' : idx === 24 ? '★' : idx + 1}</Text>
              </View>
            );
          })}
        </View>
        <View style={styles.dpad}>
          <TouchableOpacity style={styles.dirBtn} onPress={() => movePlayer(-1, 0)}>
            <Text style={styles.dirText}>↑</Text>
          </TouchableOpacity>
          <View style={styles.rowGap}>
            <TouchableOpacity style={styles.dirBtn} onPress={() => movePlayer(0, -1)}>
              <Text style={styles.dirText}>←</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.dirBtn} onPress={() => movePlayer(1, 0)}>
              <Text style={styles.dirText}>↓</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.dirBtn} onPress={() => movePlayer(0, 1)}>
              <Text style={styles.dirText}>→</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  if (gameId === 'mirror_world') {
    const checkMirror = (candidate: number[]) => {
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 3; c++) {
          const leftVal = mirrorSrc[r * 3 + c];
          const rightVal = candidate[r * 3 + (2 - c)];
          if (leftVal !== rightVal) return false;
        }
      }
      return true;
    };

    return (
      <View style={styles.center}>
        <Text style={styles.prompt}>TAP RIGHT GRID CELLS TO MIRROR THE LEFT PATTERN</Text>
        <View style={styles.dualGridRow}>
          <View style={styles.shapeCard}>
            <Text style={TYPE.micro}>SOURCE</Text>
            <View style={styles.mirror3x4}>
              {mirrorSrc.map((v, i) => (
                <View key={i} style={[styles.miniCell, v === 1 && styles.miniCellTarget]} />
              ))}
            </View>
          </View>
          <View style={styles.axisLine} />
          <View style={styles.shapeCard}>
            <Text style={[TYPE.micro, { color: COLORS.primary }]}>MIRROR</Text>
            <View style={styles.mirror3x4}>
              {mirrorUser.map((v, i) => (
                <TouchableOpacity
                  key={i}
                  onPress={() => {
                    soundEngine.playFlip();
                    const next = mirrorUser.map((x, idx) => (idx === i ? (x ? 0 : 1) : x));
                    setMirrorUser(next);
                    if (checkMirror(next)) {
                      soundEngine.playMatch(3);
                      onScoreDelta(180);
                      onFeedback('SYMMETRY RESTORED!', true);
                      setTimeout(() => finish(1), 350);
                    }
                  }}
                  style={[styles.miniCell, v === 1 && styles.miniCellPlayer]}
                />
              ))}
            </View>
          </View>
        </View>
      </View>
    );
  }

  // Spatial Construction
  const placeAt = (anchorIdx: number) => {
    const r0 = Math.floor(anchorIdx / 4);
    const c0 = anchorIdx % 4;
    const piece = pieceOffsets[activePiece];
    const next = [...board];
    for (const [dr, dc] of piece) {
      const r = r0 + dr;
      const c = c0 + dc;
      if (r < 0 || r >= 4 || c < 0 || c >= 4) {
        soundEngine.playMismatch();
        onFeedback('OUT OF BOUNDS', false);
        return;
      }
      next[r * 4 + c] = 1;
    }
    soundEngine.playFlip();
    setBoard(next);
    if (blueprint.every((v, i) => v === next[i])) {
      soundEngine.playMatch(3);
      onScoreDelta(200);
      onFeedback('BLUEPRINT ASSEMBLED!', true);
      setTimeout(() => finish(2), 350);
    }
  };

  return (
    <View style={styles.center}>
      <Text style={styles.prompt}>SELECT A PIECE, ROTATE IF NEEDED, AND TAP BOARD TO ASSEMBLE</Text>
      <View style={styles.dualGridRow}>
        <View style={styles.shapeCard}>
          <Text style={TYPE.micro}>BLUEPRINT</Text>
          <View style={styles.grid4x4}>
            {blueprint.map((v, i) => (
              <View key={i} style={[styles.miniCell, v === 1 && styles.miniCellTarget]} />
            ))}
          </View>
        </View>
        <View style={styles.shapeCard}>
          <Text style={[TYPE.micro, { color: COLORS.primary }]}>ASSEMBLY BOARD</Text>
          <View style={styles.grid4x4}>
            {board.map((v, i) => (
              <TouchableOpacity
                key={i}
                onPress={() => placeAt(i)}
                style={[styles.miniCell, v === 1 && styles.miniCellPlayer]}
              />
            ))}
          </View>
        </View>
      </View>
      <View style={styles.rowGap}>
        <TouchableOpacity
          style={[styles.dirBtn, activePiece === 0 && styles.activeBorder]}
          onPress={() => setActivePiece(0)}>
          <Text style={styles.dirText}>PIECE A (L)</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.dirBtn, activePiece === 1 && styles.activeBorder]}
          onPress={() => setActivePiece(1)}>
          <Text style={styles.dirText}>PIECE B (Z)</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.dirBtn}
          onPress={() => {
            soundEngine.playFlip();
            setBoard(new Array(16).fill(0));
          }}>
          <Text style={styles.dirText}>CLEAR</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  center: { alignItems: 'center', gap: 14, width: '100%' },
  prompt: { ...TYPE.micro, color: COLORS.primary, textAlign: 'center', fontSize: 11 },
  cubeStage: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 18 },
  cubeFace: {
    width: 116,
    height: 116,
    borderRadius: RADIUS.lg,
    borderWidth: 2,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  faceTag: { ...TYPE.micro, fontSize: 9, color: COLORS.textMuted },
  cubeControls: { alignItems: 'center', gap: 8 },
  rowGap: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'center' },
  dirBtn: {
    borderWidth: 1,
    borderColor: COLORS.borderHighlight,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  activeBorder: { borderColor: COLORS.primary, backgroundColor: 'rgba(0, 255, 163, 0.14)' },
  dirText: { ...TYPE.micro, fontSize: 11, color: COLORS.textPrimary },
  padGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center', maxWidth: 320 },
  padBtn: {
    width: 66,
    height: 60,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dualGridRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 18, alignItems: 'center', justifyContent: 'center' },
  shapeCard: { alignItems: 'center', gap: 8 },
  mini3x3: { flexDirection: 'row', flexWrap: 'wrap', width: 114, gap: 6 },
  mirror3x4: { flexDirection: 'row', flexWrap: 'wrap', width: 114, gap: 6 },
  grid4x4: { flexDirection: 'row', flexWrap: 'wrap', width: 152, gap: 6 },
  miniCell: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.xs,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  miniCellTarget: { backgroundColor: COLORS.cyan, borderColor: COLORS.cyan },
  miniCellPlayer: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  axisLine: { width: 2, height: 140, backgroundColor: COLORS.volt },
  verifyBtn: { borderRadius: RADIUS.pill, paddingHorizontal: 20, paddingVertical: 12 },
  verifyText: { color: '#FFFFFF', fontSize: 12, fontWeight: '900' },
  mazeGrid: { flexDirection: 'row', flexWrap: 'wrap', width: 250, gap: 6 },
  mazeCell: {
    width: 45,
    height: 45,
    borderRadius: RADIUS.xs,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mazePath: { borderColor: COLORS.cyan, backgroundColor: 'rgba(0, 229, 255, 0.16)' },
  mazePlayer: { borderColor: COLORS.primary, backgroundColor: COLORS.primary },
  mazeExit: { borderColor: COLORS.volt },
  cellNum: { ...TYPE.mono, fontSize: 11, color: COLORS.textPrimary, fontWeight: '800' },
  dpad: { alignItems: 'center', gap: 8 },
});

export default SpatialLabGame;
