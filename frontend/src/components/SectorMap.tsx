import React, { useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated, Easing } from 'react-native';
import { COLORS, RADIUS, TYPE } from '../theme';
import { Difficulty } from '../hooks/useGame';
import NeuralGlyph from './NeuralGlyph';

export interface SectorItem {
  id: string;
  code: string;
  name: string;
  subtitle: string;
  difficulty: Difficulty;
  pairs: number;
  theme: string;
  shardReward: number;
  accent: string;
  isBoss?: boolean;
  description: string;
  starsEarned: number;
  bestTimeMs: number | null;
}

export interface RelicItem {
  id: string;
  name: string;
  icon: string;
  cost: number;
  description: string;
}

interface SectorMapProps {
  sectors: SectorItem[];
  relics: RelicItem[];
  neuralShards: number;
  unlockedRelics: string[];
  onSelectSector: (sector: SectorItem) => void;
  onUnlockRelic: (relicId: string) => void;
  onLaunchLabGame?: (gameId: string) => void;
}

const SECTOR_LAB_MISSIONS: Record<string, Array<{ id: string; label: string }>> = {
  '01': [
    { id: 'memory_matrix', label: 'Memory Matrix' },
    { id: 'sequence_recall', label: 'Sequence Recall' },
  ],
  '02': [
    { id: 'cube_explorer', label: 'Cube Explorer' },
    { id: 'signal_hunter', label: 'Signal Hunter' },
  ],
  '03': [
    { id: 'logic_circuit', label: 'Logic Circuit' },
    { id: 'number_reactor', label: 'Number Reactor' },
  ],
  '04': [
    { id: 'tower_architect', label: 'Tower Architect' },
    { id: 'neural_gauntlet', label: 'Neural Gauntlet' },
  ],
};

const SectorEnvironmentArtwork: React.FC<{ code: string; accent: string }> = ({ code, accent }) => {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(anim, {
        toValue: 1,
        duration: code === '04' ? 2400 : 7000,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [anim, code]);

  const spin = anim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const pulse = anim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.9, 1.12, 0.9] });

  if (code === '01') {
    // Orthogonal Circuit Blueprint
    return (
      <View style={artStyles.box}>
        <View style={[artStyles.circuitH, { backgroundColor: accent }]} />
        <View style={[artStyles.circuitV, { backgroundColor: accent }]} />
        <Animated.View style={{ transform: [{ scale: pulse }] }}>
          <NeuralGlyph symbol="🧠" size={26} color={accent} />
        </Animated.View>
      </View>
    );
  }
  if (code === '02') {
    // Concentric Orbital Rings
    return (
      <View style={artStyles.box}>
        <Animated.View style={[artStyles.ringOuter, { borderColor: accent, transform: [{ rotate: spin }] }]}>
          <View style={[artStyles.ringInner, { borderColor: accent }]}>
            <NeuralGlyph symbol="🌀" size={20} color={accent} />
          </View>
        </Animated.View>
      </View>
    );
  }
  if (code === '03') {
    // Isometric Lattice
    return (
      <View style={artStyles.box}>
        <Animated.View style={[artStyles.diamond, { borderColor: accent, transform: [{ rotate: spin }] }]} />
        <NeuralGlyph symbol="💎" size={22} color={accent} />
      </View>
    );
  }
  // 04: Fractured Singularity Void
  return (
    <View style={[artStyles.box, { backgroundColor: 'rgba(255, 77, 46, 0.08)' }]}>
      <Animated.View style={[artStyles.fracture1, { backgroundColor: COLORS.primary, transform: [{ rotate: '28deg' }, { scale: pulse }] }]} />
      <Animated.View style={[artStyles.fracture2, { backgroundColor: COLORS.volt, transform: [{ rotate: '-22deg' }, { scale: pulse }] }]} />
      <NeuralGlyph symbol="⚡" size={24} color={COLORS.primary} />
    </View>
  );
};

const SectorMap: React.FC<SectorMapProps> = ({
  sectors,
  relics,
  neuralShards,
  unlockedRelics,
  onSelectSector,
  onUnlockRelic,
  onLaunchLabGame,
}) => {
  const formatBest = (ms: number | null) => (!ms ? '--.-s' : `${(ms / 1000).toFixed(1)}s`);

  return (
    <View style={styles.wrap}>
      {/* Telemetry Header Strip */}
      <View style={styles.headerStrip}>
        <View>
          <Text style={TYPE.micro}>EXPEDITION ATLAS // 04 WORLDS</Text>
          <Text style={styles.headerSub}>Select a sector environment to deploy</Text>
        </View>
        <View style={styles.shardCounter}>
          <Text style={TYPE.micro}>SHARDS</Text>
          <Text style={styles.shardNum}>{neuralShards}</Text>
        </View>
      </View>

      {/* 4 Distinct Sector Worlds */}
      <View style={styles.worldList}>
        {sectors.map((sec, idx) => {
          const accent =
            sec.code === '01'
              ? COLORS.cyan
              : sec.code === '02'
                ? COLORS.pink
                : sec.code === '03'
                  ? COLORS.volt
                  : COLORS.primary;
          const labMissions = SECTOR_LAB_MISSIONS[sec.code] || [];

          return (
            <TouchableOpacity
              key={sec.id}
              activeOpacity={0.86}
              onPress={() => onSelectSector(sec)}
              style={[
                styles.worldBlock,
                idx % 2 === 1 && styles.worldBlockAlt,
                sec.isBoss && styles.worldBoss,
              ]}>
              <SectorEnvironmentArtwork code={sec.code} accent={accent} />

              <View style={styles.worldBody}>
                <View style={styles.worldTop}>
                  <Text style={[styles.worldCode, { color: accent }]}>
                    {sec.isBoss ? 'BOSS // 04' : `SECTOR ${sec.code}`}
                  </Text>
                  <Text style={styles.stars}>
                    {'◆ '.repeat(sec.starsEarned)}
                    {'◇ '.repeat(3 - sec.starsEarned)}
                  </Text>
                </View>

                <Text style={styles.worldName}>{sec.name.toUpperCase()}</Text>
                <Text style={styles.worldSub}>{sec.subtitle} · {sec.pairs * 2} TILES</Text>
                <Text style={styles.worldDesc}>{sec.description}</Text>

                {onLaunchLabGame && labMissions.length > 0 && (
                  <View style={styles.labPillsRow}>
                    {labMissions.map(lm => (
                      <TouchableOpacity
                        key={lm.id}
                        style={styles.labPill}
                        onPress={() => onLaunchLabGame(lm.id)}>
                        <Text style={styles.labPillText}>▶ {lm.label}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}

                <View style={styles.worldFooter}>
                  <Text style={styles.monoMeta}>BEST {formatBest(sec.bestTimeMs)}</Text>
                  <Text style={styles.monoMeta}>+{sec.shardReward} SHARDS</Text>
                  <View style={[styles.deployBtn, { backgroundColor: accent }]}>
                    <Text style={styles.deployText}>DEPLOY →</Text>
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Neural Relics Armory */}
      <View style={styles.armoryHeader}>
        <Text style={TYPE.micro}>RELIC ARMORY // TACTICAL MODULES</Text>
        <Text style={styles.monoMeta}>{unlockedRelics.length}/{relics.length} EQUIPPED</Text>
      </View>

      <View style={styles.relicRow}>
        {relics.map(rel => {
          const owned = unlockedRelics.includes(rel.id);
          const canAfford = neuralShards >= rel.cost;
          return (
            <View key={rel.id} style={styles.relicTile}>
              <View style={styles.relicTop}>
                <NeuralGlyph symbol={rel.id === 'sonar_pulse' ? '👁️' : '🌀'} size={22} color={COLORS.cyan} />
                <Text style={styles.relicName}>{rel.name.toUpperCase()}</Text>
              </View>
              <Text style={styles.relicDesc}>{rel.description}</Text>
              {owned ? (
                <Text style={styles.ownedText}>ACTIVE IN HUD</Text>
              ) : (
                <TouchableOpacity
                  disabled={!canAfford}
                  onPress={() => onUnlockRelic(rel.id)}
                  style={[styles.unlockBtn, !canAfford && styles.disabled]}>
                  <Text style={styles.unlockText}>UNLOCK · {rel.cost} SHARDS</Text>
                </TouchableOpacity>
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
};

const artStyles = StyleSheet.create({
  box: {
    width: 78,
    height: 78,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  circuitH: { position: 'absolute', left: 0, right: 0, height: 1, opacity: 0.35 },
  circuitV: { position: 'absolute', top: 0, bottom: 0, width: 1, opacity: 0.35 },
  ringOuter: { width: 60, height: 60, borderRadius: 30, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  ringInner: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  diamond: { position: 'absolute', width: 46, height: 46, borderWidth: 1, transform: [{ rotate: '45deg' }] },
  fracture1: { position: 'absolute', width: 90, height: 1, transform: [{ rotate: '28deg' }], opacity: 0.5 },
  fracture2: { position: 'absolute', width: 90, height: 1, transform: [{ rotate: '-32deg' }], opacity: 0.4 },
});

const styles = StyleSheet.create({
  wrap: { gap: 18 },
  headerStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingBottom: 12,
  },
  headerSub: { color: COLORS.textSecondary, fontSize: 12, marginTop: 4 },
  shardCounter: { alignItems: 'flex-end' },
  shardNum: { ...TYPE.mono, color: COLORS.volt, fontSize: 22, fontWeight: '900' },
  worldList: { gap: 12 },
  worldBlock: {
    flexDirection: 'row',
    gap: 16,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.xs,
    padding: 16,
  },
  worldBlockAlt: {
    backgroundColor: COLORS.bgSecondary,
  },
  worldBoss: {
    borderColor: COLORS.primary,
  },
  worldBody: { flex: 1, gap: 6 },
  worldTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  worldCode: { ...TYPE.mono, fontSize: 11, fontWeight: '900', letterSpacing: 1.4 },
  stars: { ...TYPE.mono, color: COLORS.volt, fontSize: 12 },
  worldName: { color: COLORS.textPrimary, fontSize: 18, fontWeight: '900', letterSpacing: 0.6 },
  worldSub: { ...TYPE.mono, color: COLORS.textSecondary, fontSize: 11 },
  worldDesc: { color: COLORS.textSecondary, fontSize: 12, lineHeight: 17 },
  labPillsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  labPill: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.borderHighlight,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  labPillText: { ...TYPE.micro, fontSize: 10, color: COLORS.primary },
  worldFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6, gap: 8 },
  monoMeta: { ...TYPE.mono, color: COLORS.textMuted, fontSize: 11, fontWeight: '700' },
  deployBtn: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: RADIUS.xs },
  deployText: { ...TYPE.mono, color: '#FFFFFF', fontSize: 11, fontWeight: '900' },
  armoryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 16,
  },
  relicRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  relicTile: {
    flexBasis: '47%',
    flexGrow: 1,
    minWidth: 160,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.xs,
    padding: 16,
    gap: 8,
  },
  relicTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  relicName: { color: COLORS.textPrimary, fontWeight: '900', fontSize: 13, letterSpacing: 0.8 },
  relicDesc: { color: COLORS.textSecondary, fontSize: 12, lineHeight: 17 },
  ownedText: { ...TYPE.mono, color: COLORS.success, fontSize: 11, fontWeight: '800', marginTop: 4 },
  unlockBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.xs,
    paddingVertical: 8,
    alignItems: 'center',
    marginTop: 4,
  },
  unlockText: { ...TYPE.mono, color: '#FFFFFF', fontSize: 11, fontWeight: '900' },
  disabled: { opacity: 0.4 },
});

export default SectorMap;
