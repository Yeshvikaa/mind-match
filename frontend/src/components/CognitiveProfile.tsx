import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { COLORS, RADIUS, TYPE } from '../theme';
import { Difficulty } from '../hooks/useGame';

export interface FiveAxisProfile {
  spatialAccuracy: number;
  recallSpeed: number;
  retention: number;
  attentionFocus: number;
  stressResilience: number;
}

export interface CalibrationPlan {
  weakestAxis: string;
  weakestScore: number;
  title: string;
  durationSeconds: number;
  drillMode: Difficulty;
  recommendedDifficulty: Difficulty;
  instruction: string;
}

interface CognitiveProfileProps {
  profile: FiveAxisProfile;
  calibration?: CalibrationPlan | null;
  frictionMap?: Record<string, { flips: number; backtracks: number; heat: number }>;
  onStartCalibration?: (difficulty: Difficulty) => void;
}

const AXIS_META: Array<{ key: keyof FiveAxisProfile; label: string; color: string }> = [
  { key: 'spatialAccuracy', label: 'SPATIAL ACCURACY', color: COLORS.success },
  { key: 'recallSpeed', label: 'RECALL SPEED', color: COLORS.cyan },
  { key: 'retention', label: 'RETENTION', color: COLORS.textPrimary },
  { key: 'attentionFocus', label: 'ATTENTION FOCUS', color: COLORS.volt },
  { key: 'stressResilience', label: 'STRESS RESILIENCE', color: COLORS.primary },
];

const CognitiveProfile: React.FC<CognitiveProfileProps> = ({
  profile,
  calibration,
  frictionMap = {},
  onStartCalibration,
}) => {
  const frictionEntries = Object.entries(frictionMap);

  const getHeatColor = (heat: number) => {
    if (heat >= 0.65) return 'rgba(255, 77, 46, 0.35)';
    if (heat >= 0.3) return 'rgba(245, 158, 11, 0.22)';
    return 'rgba(56, 189, 248, 0.14)';
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.panel}>
        <Text style={TYPE.micro}>5-AXIS COGNITIVE TELEMETRY</Text>
        {AXIS_META.map(axis => {
          const val = profile[axis.key] ?? 75;
          return (
            <View key={axis.key} style={styles.barRow}>
              <Text style={styles.barLabel}>{axis.label}</Text>
              <View style={styles.barTrack}>
                <View style={[styles.barFill, { width: `${val}%`, backgroundColor: axis.color }]} />
              </View>
              <Text style={styles.barVal}>{val}%</Text>
            </View>
          );
        })}
      </View>

      {calibration && (
        <View style={styles.calibBox}>
          <View style={styles.calibHeader}>
            <Text style={styles.calibTag}>1-MIN PRESCRIPTIVE CALIBRATION</Text>
            <Text style={styles.calibWeak}>{calibration.weakestScore}%</Text>
          </View>
          <Text style={styles.calibTitle}>{calibration.title.toUpperCase()}</Text>
          <Text style={styles.calibDesc}>{calibration.instruction}</Text>
          {onStartCalibration && (
            <TouchableOpacity
              style={styles.calibBtn}
              onPress={() => onStartCalibration(calibration.recommendedDifficulty)}>
              <Text style={styles.calibBtnText}>
                RUN 60S DRILL ({calibration.recommendedDifficulty.toUpperCase()}) →
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {frictionEntries.length > 0 && (
        <View style={styles.panel}>
          <View style={styles.heatHeader}>
            <Text style={TYPE.micro}>Board Memory Heat-Map</Text>
            <Text style={styles.heatLegend}>Blue: Smooth · Red: High Friction</Text>
          </View>
          <View style={styles.heatGrid}>
            {frictionEntries.slice(0, 32).map(([idx, cell]) => (
              <View
                key={idx}
                style={[styles.heatCell, { backgroundColor: getHeatColor(cell.heat) }]}>
                <Text style={styles.heatIdx}>{String(Number(idx) + 1).padStart(2, '0')}</Text>
                <Text style={styles.heatSub}>{cell.flips}F</Text>
              </View>
            ))}
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { gap: 12, width: '100%' },
  panel: {
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderBottomWidth: 3,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: 16,
    gap: 10,
  },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  barLabel: { ...TYPE.mono, width: 124, color: COLORS.textSecondary, fontSize: 11, fontWeight: '700' },
  barTrack: { flex: 1, height: 8, borderRadius: 4, backgroundColor: 'rgba(255, 255, 255, 0.16)', overflow: 'hidden' },
  barFill: { height: '100%' },
  barVal: { ...TYPE.mono, width: 38, color: COLORS.textPrimary, fontWeight: '800', fontSize: 11, textAlign: 'right' },
  calibBox: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.cyan,
    borderRadius: RADIUS.xs,
    padding: 16,
    gap: 8,
  },
  calibHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  calibTag: { ...TYPE.mono, color: COLORS.cyan, fontSize: 10, fontWeight: '900' },
  calibWeak: { ...TYPE.mono, color: COLORS.volt, fontSize: 12, fontWeight: '900' },
  calibTitle: { color: COLORS.textPrimary, fontSize: 14, fontWeight: '900', letterSpacing: 0.4 },
  calibDesc: { color: COLORS.textSecondary, fontSize: 12, lineHeight: 18 },
  calibBtn: {
    backgroundColor: COLORS.cyan,
    borderRadius: RADIUS.xs,
    paddingVertical: 11,
    alignItems: 'center',
    marginTop: 4,
  },
  calibBtnText: { ...TYPE.mono, color: '#FFFFFF', fontSize: 11, fontWeight: '900' },
  heatHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 4 },
  heatLegend: { ...TYPE.mono, color: COLORS.textMuted, fontSize: 9 },
  heatGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  heatCell: {
    width: 42,
    height: 38,
    borderRadius: RADIUS.xs,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heatIdx: { ...TYPE.mono, color: COLORS.textPrimary, fontSize: 10, fontWeight: '800' },
  heatSub: { ...TYPE.mono, color: COLORS.textSecondary, fontSize: 9 },
});

export default CognitiveProfile;
