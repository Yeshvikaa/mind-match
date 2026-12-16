import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated, Platform, ScrollView } from 'react-native';
import { COLORS, RADIUS, TYPE } from '../../../theme';
import { soundEngine } from '../../../utils/soundEngine';
import { LabPlayProps } from '../../memory/MemoryLabGame';
import {
  CIRCUIT_MODES,
  CircuitMode,
  ConnectorKind,
  CellSpec,
  Dir,
  getCircuitLevel,
  getOpenPorts,
  simulateCircuit,
} from './circuitEngine';

const CONNECTOR_LABELS: Record<ConnectorKind, string> = {
  straight: '— LINE',
  corner: '└ BEND',
  tee: '┴ SPLIT',
  oneway: '→ DIODE',
};

const LogicCircuitGame: React.FC<LabPlayProps> = ({
  level,
  hintSignal,
  onScoreDelta,
  onMistake,
  onHintText,
  onFeedback,
  onComplete,
}) => {
  const [mode, setMode] = useState<CircuitMode>('power_restoration');
  const [stage, setStage] = useState(1);
  const [spec, setSpec] = useState(() => getCircuitLevel(level, 'power_restoration', 1));
  const [cells, setCells] = useState<CellSpec[]>(() => getCircuitLevel(level, 'power_restoration', 1).cells);
  const [tray, setTray] = useState<Record<ConnectorKind, number>>(
    () => getCircuitLevel(level, 'power_restoration', 1).tray,
  );
  const [switches, setSwitches] = useState(() => getCircuitLevel(level, 'power_restoration', 1).initialSwitches);
  const [selectedTool, setSelectedTool] = useState<ConnectorKind | 'remove' | null>(null);
  const [moves, setMoves] = useState(0);

  const mistakesRef = useRef(0);
  const pulseAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1, duration: 900, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 0, duration: 900, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulseAnim]);

  const loadStage = (targetMode: CircuitMode, targetStage: number) => {
    const nextSpec = getCircuitLevel(level, targetMode, targetStage);
    setSpec(nextSpec);
    setCells(nextSpec.cells.map(c => ({ ...c })));
    setTray({ ...nextSpec.tray });
    setSwitches({ ...nextSpec.initialSwitches });
    setSelectedTool(null);
  };

  useEffect(() => {
    mistakesRef.current = 0;
    setMoves(0);
    setStage(1);
    loadStage(mode, 1);
  }, [level, mode]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (hintSignal > 0) {
      onHintText(spec.hint);
    }
  }, [hintSignal]); // eslint-disable-line react-hooks/exhaustive-deps

  const sim = simulateCircuit(cells, switches, spec.cols, spec.rows);

  const placeConnectorAt = (cellId: number, kind: ConnectorKind) => {
    const target = cells[cellId];
    if (!target || target.kind !== 'empty' || (tray[kind] || 0) <= 0) return;
    soundEngine.playFlip();
    setCells(prev =>
      prev.map(c => (c.id === cellId ? { ...c, kind: 'wire', connector: kind, rotation: 0, locked: false } : c)),
    );
    setTray(prev => ({ ...prev, [kind]: prev[kind] - 1 }));
    setSelectedTool(null);
    setMoves(m => m + 1);
  };

  const handleCellPress = (cell: CellSpec) => {
    if (cell.kind === 'switch') {
      soundEngine.playButton();
      setSwitches(prev => ({
        ...prev,
        [cell.switchId === 'B' ? 'B' : 'A']: !(cell.switchId === 'B' ? prev.B : prev.A),
      }));
      setMoves(m => m + 1);
      return;
    }

    if (selectedTool === 'remove') {
      if (cell.kind === 'wire' && !cell.locked && cell.connector) {
        soundEngine.playFlip();
        const removedKind = cell.connector;
        setCells(prev => prev.map(c => (c.id === cell.id ? { id: c.id, kind: 'empty' } : c)));
        setTray(prev => ({ ...prev, [removedKind]: (prev[removedKind] || 0) + 1 }));
        setMoves(m => m + 1);
      }
      return;
    }

    if (selectedTool && cell.kind === 'empty') {
      placeConnectorAt(cell.id, selectedTool);
      return;
    }

    if (cell.kind === 'wire' && !cell.locked) {
      soundEngine.playFlip();
      setCells(prev =>
        prev.map(c => (c.id === cell.id ? { ...c, rotation: (((c.rotation || 0) + 1) % 4) as Dir } : c)),
      );
      setMoves(m => m + 1);
    }
  };

  const handleActivate = () => {
    if (sim.allTargetsPowered) {
      soundEngine.playMatch(3);
      const effBonus = Math.max(0, (spec.maxMoves - moves) * 15);
      onScoreDelta(180 + level * 6 + effBonus);
      onFeedback('CIRCUIT ENERGIZED — MACHINE RESTORED!', true);

      if (stage < spec.stages) {
        const nextStage = stage + 1;
        setStage(nextStage);
        setTimeout(() => loadStage(mode, nextStage), 550);
      } else {
        const acc = Math.max(55, Math.round((1 / (1 + mistakesRef.current * 0.35)) * 100));
        setTimeout(() => onComplete(acc), 450);
      }
    } else {
      soundEngine.playMismatch();
      mistakesRef.current += 1;
      onMistake();
      onFeedback(sim.diagnostic, false);
    }
  };

  const dotOpacity = pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1] });

  return (
    <View style={styles.wrap}>
      {/* Mode Selector */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.modeRow}>
        {CIRCUIT_MODES.map(m => {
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

      {/* Workshop Status */}
      <View style={styles.statusRow}>
        <Text style={styles.stageTag}>
          {spec.title.toUpperCase()} {spec.stages > 1 ? `· STAGE ${stage}/${spec.stages}` : ''}
        </Text>
        <Text style={styles.movesTag}>MOVES {moves}</Text>
      </View>

      {/* Live Diagnostic Banner */}
      <View style={[styles.diagBox, sim.allTargetsPowered && styles.diagBoxOk]}>
        <Text style={[styles.diagText, sim.allTargetsPowered && { color: COLORS.success }]}>
          {sim.diagnostic}
        </Text>
      </View>

      {/* Interactive 4x3 Circuit Grid */}
      <View style={[styles.board, { width: spec.cols * 76 }]}>
        {cells.map(cell => {
          const energized = sim.energizedCells.has(cell.id);
          const conduitColor = energized ? COLORS.success : '#94A3B8';
          const ports =
            cell.kind === 'wire' && cell.connector
              ? getOpenPorts(cell.connector, cell.rotation || 0)
              : [];

          const webDropProps: any =
            Platform.OS === 'web'
              ? {
                  onDragOver: (e: any) => {
                    if (cell.kind === 'empty') e.preventDefault();
                  },
                  onDrop: (e: any) => {
                    e.preventDefault();
                    const kind = e.dataTransfer?.getData('text/plain') as ConnectorKind;
                    if (kind && (kind === 'straight' || kind === 'corner' || kind === 'tee' || kind === 'oneway')) {
                      placeConnectorAt(cell.id, kind);
                    }
                  },
                }
              : {};

          const switchOn = cell.kind === 'switch' ? (cell.switchId === 'B' ? switches.B : switches.A) : false;
          const gateState = cell.kind === 'gate' ? sim.gateStates[cell.id] : undefined;

          return (
            <View key={cell.id} {...webDropProps}>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => handleCellPress(cell)}
                style={[
                  styles.cell,
                  cell.kind === 'blocked' && styles.cellBlocked,
                  cell.kind === 'empty' && selectedTool && selectedTool !== 'remove' && styles.cellReady,
                  energized && styles.cellEnergized,
                ]}>
                {cell.kind === 'source' && (
                  <View style={styles.nodeInner}>
                    <Text style={styles.nodeTitle}>PWR</Text>
                    <Animated.View style={[styles.liveOrb, { opacity: dotOpacity, backgroundColor: COLORS.success }]} />
                  </View>
                )}

                {cell.kind === 'switch' && (
                  <View style={styles.nodeInner}>
                    <Text style={styles.nodeTitle}>SW {cell.switchId}</Text>
                    <Text style={[styles.switchState, { color: switchOn ? COLORS.success : COLORS.danger }]}>
                      {switchOn ? 'ON (1)' : 'OFF (0)'}
                    </Text>
                  </View>
                )}

                {cell.kind === 'gate' && (
                  <View style={styles.nodeInner}>
                    <Text style={[styles.gateTitle, { color: gateState?.output ? COLORS.success : COLORS.pink }]}>
                      {cell.gateKind}
                    </Text>
                    <Text style={styles.gateOut}>{gateState?.output ? 'OUT: 1' : 'OUT: 0'}</Text>
                  </View>
                )}

                {cell.kind === 'target' && (
                  <View style={styles.nodeInner}>
                    <Text style={[styles.nodeTitle, { color: energized ? COLORS.success : COLORS.textSecondary }]}>
                      {cell.targetId || 'OUT'}
                    </Text>
                    <Text style={styles.targetIcon}>{energized ? '⚡ ON' : '○ OFF'}</Text>
                  </View>
                )}

                {cell.kind === 'blocked' && <Text style={styles.blockedX}>✕</Text>}

                {cell.kind === 'wire' && (
                  <View style={styles.wireWrap}>
                    <View style={[styles.wireCenter, { backgroundColor: conduitColor }]} />
                    {ports.includes(0) && <View style={[styles.armTop, { backgroundColor: conduitColor }]} />}
                    {ports.includes(1) && <View style={[styles.armRight, { backgroundColor: conduitColor }]} />}
                    {ports.includes(2) && <View style={[styles.armBottom, { backgroundColor: conduitColor }]} />}
                    {ports.includes(3) && <View style={[styles.armLeft, { backgroundColor: conduitColor }]} />}
                    {cell.connector === 'oneway' && (
                      <Text style={styles.diodeBadge}>D</Text>
                    )}
                    {!cell.locked && <Text style={styles.rotHint}>↻</Text>}
                  </View>
                )}
              </TouchableOpacity>
            </View>
          );
        })}
      </View>

      {/* Component Inventory Tray (Drag on Web or Tap to Place) */}
      <View style={styles.trayBox}>
        <Text style={styles.trayTitle}>COMPONENT TRAY (TAP OR DRAG TO PLACE · TAP WIRE TO ROTATE)</Text>
        <View style={styles.trayRow}>
          {(['straight', 'corner', 'tee', 'oneway'] as ConnectorKind[]).map(kind => {
            const count = tray[kind] || 0;
            const active = selectedTool === kind;
            const webDragProps: any =
              Platform.OS === 'web' && count > 0
                ? {
                    draggable: true,
                    onDragStart: (e: any) => e.dataTransfer?.setData('text/plain', kind),
                  }
                : {};
            return (
              <View key={kind} {...webDragProps}>
                <TouchableOpacity
                  disabled={count <= 0}
                  style={[styles.trayBtn, active && styles.trayBtnActive, count <= 0 && styles.disabled]}
                  onPress={() => {
                    soundEngine.playButton();
                    setSelectedTool(active ? null : kind);
                  }}>
                  <Text style={[styles.trayText, active && { color: '#FFFFFF' }]}>
                    {CONNECTOR_LABELS[kind]} ({count})
                  </Text>
                </TouchableOpacity>
              </View>
            );
          })}
          <TouchableOpacity
            style={[styles.trayBtn, selectedTool === 'remove' && styles.removeActive]}
            onPress={() => {
              soundEngine.playButton();
              setSelectedTool(selectedTool === 'remove' ? null : 'remove');
            }}>
            <Text style={[styles.trayText, selectedTool === 'remove' && { color: '#FFFFFF' }]}>REMOVE</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Action Buttons */}
      <View style={styles.actionRow}>
        <TouchableOpacity
          style={styles.resetBtn}
          onPress={() => {
            soundEngine.playFlip();
            loadStage(mode, stage);
          }}>
          <Text style={styles.resetText}>RESET</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.activateBtn, sim.allTargetsPowered && styles.activateReady]}
          onPress={handleActivate}>
          <Text style={styles.activateText}>
            {sim.allTargetsPowered ? 'ACTIVATE MACHINE →' : 'TEST CIRCUIT →'}
          </Text>
        </TouchableOpacity>
      </View>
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
  modePillActive: { backgroundColor: COLORS.pink, borderColor: COLORS.pink },
  modeText: { ...TYPE.micro, fontSize: 10, color: COLORS.textSecondary },
  modeTextActive: { color: '#FFFFFF', fontWeight: '900' },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', maxWidth: 320 },
  stageTag: { ...TYPE.micro, fontSize: 10, color: COLORS.pink },
  movesTag: { ...TYPE.mono, fontSize: 11, color: COLORS.textSecondary, fontWeight: '800' },
  diagBox: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  diagBoxOk: { borderColor: COLORS.success, backgroundColor: '#ECFDF5' },
  diagText: { color: COLORS.textSecondary, fontSize: 11, fontWeight: '700', textAlign: 'center' },
  board: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  cell: {
    width: 68,
    height: 68,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderBottomWidth: 3,
    borderColor: COLORS.border,
    borderBottomColor: '#CBD5E1',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  cellBlocked: { backgroundColor: '#E2E8F0', borderColor: '#CBD5E1' },
  cellReady: { borderColor: COLORS.primary, backgroundColor: '#EEF2FF' },
  cellEnergized: { borderColor: COLORS.success, backgroundColor: '#ECFDF5' },
  nodeInner: { alignItems: 'center', justifyContent: 'center', gap: 3 },
  nodeTitle: { ...TYPE.micro, fontSize: 10, color: COLORS.textPrimary },
  liveOrb: { width: 12, height: 12, borderRadius: 6 },
  switchState: { ...TYPE.mono, fontSize: 10, fontWeight: '900' },
  gateTitle: { ...TYPE.mono, fontSize: 15, fontWeight: '900' },
  gateOut: { ...TYPE.mono, fontSize: 9, color: COLORS.textSecondary, fontWeight: '800' },
  targetIcon: { ...TYPE.mono, fontSize: 10, color: COLORS.textPrimary, fontWeight: '800' },
  blockedX: { fontSize: 18, color: COLORS.textMuted, fontWeight: '900' },
  wireWrap: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center', position: 'relative' },
  wireCenter: { width: 14, height: 14, borderRadius: 7 },
  armTop: { position: 'absolute', top: 0, width: 10, height: '50%' },
  armBottom: { position: 'absolute', bottom: 0, width: 10, height: '50%' },
  armLeft: { position: 'absolute', left: 0, height: 10, width: '50%' },
  armRight: { position: 'absolute', right: 0, height: 10, width: '50%' },
  diodeBadge: {
    ...TYPE.mono,
    position: 'absolute',
    fontSize: 9,
    fontWeight: '900',
    color: '#FFFFFF',
    backgroundColor: COLORS.volt,
    paddingHorizontal: 3,
    borderRadius: 4,
  },
  rotHint: { position: 'absolute', bottom: 2, right: 4, fontSize: 10, color: COLORS.textMuted, fontWeight: '800' },
  trayBox: { width: '100%', maxWidth: 400, gap: 6, alignItems: 'center' },
  trayTitle: { ...TYPE.micro, fontSize: 9, color: COLORS.textMuted, textAlign: 'center' },
  trayRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' },
  trayBtn: {
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: RADIUS.sm,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  trayBtnActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  removeActive: { backgroundColor: COLORS.danger, borderColor: COLORS.danger },
  trayText: { ...TYPE.mono, fontSize: 10, fontWeight: '800', color: COLORS.textPrimary },
  disabled: { opacity: 0.35 },
  actionRow: { flexDirection: 'row', gap: 10, width: '100%', maxWidth: 360 },
  resetBtn: {
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  resetText: { ...TYPE.micro, fontSize: 11, color: COLORS.textSecondary },
  activateBtn: {
    flex: 1,
    backgroundColor: COLORS.pink,
    borderRadius: RADIUS.pill,
    paddingVertical: 12,
    alignItems: 'center',
  },
  activateReady: { backgroundColor: COLORS.success },
  activateText: { color: '#FFFFFF', fontSize: 12, fontWeight: '900', letterSpacing: 0.8 },
});

export default LogicCircuitGame;
