import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { COLORS, RADIUS, TYPE } from '../theme';
import { soundEngine } from '../utils/soundEngine';

interface NeuralHUDProps {
  time: number;
  moves: number;
  matchesFound: number;
  pairs: number;
  multiplier: number;
  combo: number;
  gameStatus: string;
  unlockedRelics: string[];
  sonarUsed: boolean;
  chronoUsed: boolean;
  chronoActive: boolean;
  distortionActive: boolean;
  onSonar: () => void;
  onChrono: () => void;
  onPause: () => void;
}

const NeuralHUD: React.FC<NeuralHUDProps> = ({
  time,
  moves,
  matchesFound,
  pairs,
  multiplier,
  combo,
  gameStatus,
  unlockedRelics,
  sonarUsed,
  chronoUsed,
  chronoActive,
  distortionActive,
  onSonar,
  onChrono,
  onPause,
}) => {
  const [muted, setMuted] = useState(soundEngine.isMuted());
  const progressPct = pairs > 0 ? Math.round((matchesFound / pairs) * 100) : 0;
  const formatTime = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  const hasSonar = unlockedRelics.includes('sonar_pulse');
  const hasChrono = unlockedRelics.includes('chrono_anchor');
  const multColor = multiplier >= 4 ? COLORS.primary : multiplier >= 2 ? COLORS.volt : COLORS.textPrimary;

  return (
    <View style={styles.wrap}>
      {/* Precision Telemetry Ruler */}
      <View style={styles.ruler}>
        <View style={styles.cell}>
          <Text style={TYPE.micro}>SYNC</Text>
          <Text style={styles.val}>{progressPct}% · {matchesFound}/{pairs}</Text>
        </View>
        <View style={styles.div} />
        <View style={styles.cell}>
          <Text style={TYPE.micro}>{chronoActive ? 'FROZEN' : 'CLOCK'}</Text>
          <Text style={[styles.val, chronoActive && { color: COLORS.cyan }]}>
            {chronoActive ? 'ANCHOR' : formatTime(time)}
          </Text>
        </View>
        <View style={styles.div} />
        <View style={styles.cell}>
          <Text style={TYPE.micro}>MOVES</Text>
          <Text style={styles.val}>{String(moves).padStart(2, '0')}</Text>
        </View>
        <View style={styles.div} />
        <View style={styles.cell}>
          <Text style={TYPE.micro}>COMBO</Text>
          <Text style={[styles.val, { color: multColor }]}>
            {multiplier}X{combo >= 3 ? '!' : ''}
          </Text>
        </View>

        <View style={styles.actions}>
          <TouchableOpacity style={styles.iconBtn} onPress={() => setMuted(soundEngine.toggleMute())}>
            <Text style={styles.iconText}>{muted ? 'MUTE' : 'SFX'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn} onPress={onPause}>
            <Text style={styles.iconText}>{gameStatus === 'paused' ? '▶' : 'II'}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Progress Hairline Bar */}
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${progressPct}%` }]} />
      </View>

      {/* Relics & Distortion Strip */}
      {(hasSonar || hasChrono || distortionActive) && (
        <View style={styles.relicRow}>
          {hasSonar && (
            <TouchableOpacity
              disabled={sonarUsed}
              onPress={onSonar}
              style={[styles.relicBtn, sonarUsed && styles.relicUsed]}>
              <Text style={styles.relicText}>SONAR PULSE {sonarUsed ? '[USED]' : '[READY]'}</Text>
            </TouchableOpacity>
          )}
          {hasChrono && (
            <TouchableOpacity
              disabled={chronoUsed}
              onPress={onChrono}
              style={[styles.relicBtn, chronoUsed && styles.relicUsed]}>
              <Text style={styles.relicText}>CHRONO ANCHOR {chronoUsed ? '[USED]' : '[READY]'}</Text>
            </TouchableOpacity>
          )}
          {distortionActive && (
            <View style={styles.distortionPill}>
              <Text style={styles.distortionText}>SINGULARITY SCRAMBLE</Text>
            </View>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { width: '100%', gap: 8 },
  ruler: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.xs,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
  },
  cell: { flex: 1, gap: 2 },
  div: { width: 1, height: 26, backgroundColor: COLORS.border },
  val: { ...TYPE.mono, color: COLORS.textPrimary, fontSize: 14, fontWeight: '800' },
  actions: { flexDirection: 'row', gap: 6 },
  iconBtn: {
    borderWidth: 1,
    borderColor: COLORS.borderHighlight,
    borderRadius: RADIUS.xs,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  iconText: { ...TYPE.mono, color: COLORS.textPrimary, fontSize: 10, fontWeight: '800' },
  progressTrack: { height: 2, backgroundColor: 'rgba(242, 239, 233, 0.1)', width: '100%' },
  progressFill: { height: '100%', backgroundColor: COLORS.primary },
  relicRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  relicBtn: {
    borderWidth: 1,
    borderColor: COLORS.cyan,
    backgroundColor: 'rgba(56, 189, 248, 0.1)',
    borderRadius: RADIUS.xs,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  relicUsed: { opacity: 0.35, borderColor: COLORS.border },
  relicText: { ...TYPE.mono, color: COLORS.cyan, fontSize: 10, fontWeight: '800' },
  distortionPill: {
    backgroundColor: 'rgba(255, 77, 46, 0.2)',
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: RADIUS.xs,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  distortionText: { ...TYPE.mono, color: COLORS.primary, fontSize: 10, fontWeight: '900' },
});

export default NeuralHUD;
