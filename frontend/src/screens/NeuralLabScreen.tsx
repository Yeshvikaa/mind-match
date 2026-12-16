import React, { useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Platform } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useOdyssey } from '../context/OdysseyContext';
import { API_BASE } from '../config';
import CognitiveProfile from '../components/CognitiveProfile';
import NeuralGlyph from '../components/NeuralGlyph';
import { COLORS, CONTENT_MAX_WIDTH, RADIUS, TYPE } from '../theme';
import { Difficulty } from '../hooks/useGame';

const AVATAR_COLORS = ['#4F46E5', '#0284C7', '#059669', '#D97706', '#E11D48'];

const NeuralLabScreen: React.FC = () => {
  const { authHeaders, addToast } = useAuth();
  const {
    odysseyState,
    neuralShards,
    catalogs,
    updateAvatar,
    companionAction,
    unlockSkillNode,
    upgradePower,
  } = useOdyssey();
  const navigation = useNavigation<any>();

  const [tab, setTab] = useState<'intelligence' | 'avatar' | 'companions' | 'armory'>('intelligence');
  const [statsData, setStatsData] = useState<any>(null);

  const fetchStats = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API_BASE}/game/stats`, authHeaders());
      if (data.success) setStatsData(data);
    } catch {
      // ignore
    }
  }, [authHeaders]);

  useFocusEffect(
    useCallback(() => {
      fetchStats();
    }, [fetchStats]),
  );

  const baseProfile = statsData?.cognitiveProfile || {
    spatialAccuracy: 75,
    recallSpeed: 72,
    retention: 78,
    attentionFocus: 80,
    stressResilience: 74,
  };
  const labAxes = odysseyState?.missions_progress?.labAxisScores || {};
  const cognitiveProfile = {
    spatialAccuracy: typeof labAxes.spatialAccuracy === 'number' ? Math.round((baseProfile.spatialAccuracy + labAxes.spatialAccuracy) / 2) : baseProfile.spatialAccuracy,
    recallSpeed: typeof labAxes.recallSpeed === 'number' ? Math.round((baseProfile.recallSpeed + labAxes.recallSpeed) / 2) : baseProfile.recallSpeed,
    retention: typeof labAxes.retention === 'number' ? Math.round((baseProfile.retention + labAxes.retention) / 2) : baseProfile.retention,
    attentionFocus: typeof labAxes.attentionFocus === 'number' ? Math.round((baseProfile.attentionFocus + labAxes.attentionFocus) / 2) : baseProfile.attentionFocus,
    stressResilience: typeof labAxes.stressResilience === 'number' ? Math.round((baseProfile.stressResilience + labAxes.stressResilience) / 2) : baseProfile.stressResilience,
  };

  const cosmetics = catalogs?.cosmetics || [];
  const unlockedCosmetics = odysseyState?.unlocked_cosmetics || [];
  const avatar = odysseyState?.avatar || {};
  const companions = catalogs?.companions || [];
  const compState = odysseyState?.companions || {};
  const equippedComp = odysseyState?.equipped_companion;
  const powers = catalogs?.powers || [];
  const powerLevels = odysseyState?.power_levels || {};
  const skillTree = catalogs?.skillTree || [];
  const unlockedSkills = odysseyState?.skill_tree || [];

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.scroll}>
      <View style={styles.container}>
        <View style={styles.headerRow}>
          <View>
            <Text style={TYPE.micro}>COGNITIVE INSIGHTS · AVATAR · COMPANIONS · GEAR</Text>
            <Text style={styles.title}>Brain Lab & Gear</Text>
          </View>
          <View style={styles.shardBox}>
            <Text style={TYPE.micro}>SHARDS</Text>
            <Text style={styles.shardsVal}>{neuralShards}</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.brainLabBanner}
          onPress={() => navigation.navigate('MiniGames')}>
          <View style={styles.flex1}>
            <Text style={styles.bannerKicker}>6 LABS + HYBRID GAUNTLETS · 30 LEVELS EACH</Text>
            <Text style={styles.bannerTitle}>Enter Interactive Brain Lab (35 Games)</Text>
          </View>
          <Text style={styles.bannerCta}>OPEN →</Text>
        </TouchableOpacity>

        <View style={styles.tabs}>
          {([
            { id: 'intelligence', label: 'AI LAB' },
            { id: 'avatar', label: 'AVATAR' },
            { id: 'companions', label: 'ALLIES' },
            { id: 'armory', label: 'ARMORY' },
          ] as const).map(t => (
            <TouchableOpacity
              key={t.id}
              style={[styles.tab, tab === t.id && styles.tabActive]}
              onPress={() => setTab(t.id)}>
              <Text style={[styles.tabText, tab === t.id && styles.tabTextActive]}>{t.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {tab === 'intelligence' && (
          <View style={styles.stack}>
            <CognitiveProfile
              profile={cognitiveProfile}
              calibration={statsData?.calibration || null}
              frictionMap={statsData?.latestFrictionMap || {}}
              onStartCalibration={(diff: Difficulty) => {
                addToast('Starting 60s Neural Calibration', 'info');
                navigation.navigate('Expedition', { calibrationDifficulty: diff });
              }}
            />
            <TouchableOpacity
              style={styles.miniBtn}
              onPress={() => navigation.navigate('MiniGames')}>
              <Text style={styles.miniBtnText}>OPEN 6 COGNITIVE MINI-GAMES →</Text>
            </TouchableOpacity>
          </View>
        )}

        {tab === 'avatar' && (
          <View style={styles.stack}>
            <View style={styles.avatarPreview}>
              <View style={[styles.avatarOrb, { borderColor: avatar.color || COLORS.primary }]}>
                <NeuralGlyph
                  symbol={avatar.gender === 'cyber-m' ? '👑' : '🧠'}
                  size={34}
                  color={avatar.color || COLORS.primary}
                />
              </View>
              <Text style={styles.previewTitle}>{odysseyState?.active_title?.toUpperCase() || 'NEURAL INITIATE'}</Text>
              <View style={styles.genderRow}>
                {(['cyber-f', 'cyber-m'] as const).map(g => (
                  <TouchableOpacity
                    key={g}
                    style={[styles.pillBtn, avatar.gender === g && styles.pillActive]}
                    onPress={() => updateAvatar({ equip: { gender: g } })}>
                    <Text style={styles.pillText}>{g === 'cyber-f' ? 'MODEL F' : 'MODEL M'}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <View style={styles.colorRow}>
                {AVATAR_COLORS.map(c => (
                  <TouchableOpacity
                    key={c}
                    onPress={() => updateAvatar({ equip: { color: c } })}
                    style={[styles.colorDot, { backgroundColor: c }, avatar.color === c && styles.colorActive]}
                  />
                ))}
              </View>
            </View>

            <View style={styles.grid}>
              {cosmetics.map((c: any) => {
                const owned = unlockedCosmetics.includes(c.id);
                const equipped = avatar[c.category] === c.id || odysseyState?.active_title === c.id;
                return (
                  <View key={c.id} style={styles.itemCard}>
                    <NeuralGlyph symbol={c.icon} size={24} color={equipped ? COLORS.volt : COLORS.textPrimary} />
                    <Text style={styles.itemName}>{c.name.toUpperCase()}</Text>
                    <Text style={styles.itemRarity}>{c.rarity.toUpperCase()} · {c.category.toUpperCase()}</Text>
                    {equipped ? (
                      <Text style={styles.equippedTag}>EQUIPPED</Text>
                    ) : owned ? (
                      <TouchableOpacity
                        style={styles.actionBtn}
                        onPress={() => updateAvatar({ equip: { [c.category]: c.id } })}>
                        <Text style={styles.actionTextDark}>EQUIP</Text>
                      </TouchableOpacity>
                    ) : (
                      <TouchableOpacity
                        style={styles.buyBtn}
                        onPress={() => updateAvatar({ buyCosmeticId: c.id, equip: { [c.category]: c.id } })}>
                        <Text style={styles.actionTextDark}>{c.cost} SHARDS</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {tab === 'companions' && (
          <View style={styles.stack}>
            {companions.map((comp: any) => {
              const info = compState[comp.id];
              const unlocked = Boolean(info?.unlocked);
              const isEquipped = equippedComp === comp.id;
              const upgradeCost = (info?.level || 1) * 35;
              return (
                <View key={comp.id} style={styles.compRow}>
                  <NeuralGlyph symbol={comp.icon} size={26} color={isEquipped ? COLORS.volt : COLORS.cyan} />
                  <View style={styles.flex1}>
                    <Text style={styles.itemName}>
                      {comp.name} {unlocked ? `// LV.${info.level}` : ''}
                    </Text>
                    <Text style={styles.compAbility}>{comp.rarity.toUpperCase()} · {comp.ability}</Text>
                  </View>
                  <View style={styles.compActions}>
                    {!unlocked ? (
                      <TouchableOpacity
                        style={styles.buyBtn}
                        onPress={() => companionAction(comp.id, 'unlock')}>
                        <Text style={styles.actionTextDark}>UNLOCK {comp.unlockCost}</Text>
                      </TouchableOpacity>
                    ) : (
                      <>
                        <TouchableOpacity
                          style={[styles.actionBtn, isEquipped && styles.equippedBtn]}
                          onPress={() => companionAction(comp.id, isEquipped ? 'unequip' : 'equip')}>
                          <Text style={isEquipped ? styles.actionTextLight : styles.actionTextDark}>
                            {isEquipped ? 'UNEQUIP' : 'EQUIP'}
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.buyBtn}
                          onPress={() => companionAction(comp.id, 'upgrade')}>
                          <Text style={styles.actionTextDark}>UPGRADE {upgradeCost}</Text>
                        </TouchableOpacity>
                      </>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {tab === 'armory' && (
          <View style={styles.stack}>
            <Text style={TYPE.micro}>TACTICAL POWERS & RELICS</Text>
            <View style={styles.grid}>
              {powers.map((p: any) => {
                const lvl = powerLevels[p.id] || 0;
                const cost = p.baseCost + lvl * 25;
                return (
                  <View key={p.id} style={styles.itemCard}>
                    <NeuralGlyph symbol={p.icon} size={24} color={COLORS.cyan} />
                    <Text style={styles.itemName}>{p.name.toUpperCase()}</Text>
                    <Text style={styles.itemRarity}>LV.{lvl} · {p.energyCost} ENERGY</Text>
                    <Text style={styles.powerDesc}>{p.desc}</Text>
                    <TouchableOpacity style={styles.buyBtn} onPress={() => upgradePower(p.id)}>
                      <Text style={styles.actionTextDark}>{lvl === 0 ? 'UNLOCK' : 'UPGRADE'} {cost}</Text>
                    </TouchableOpacity>
                  </View>
                );
              })}
            </View>

            <Text style={[TYPE.micro, { marginTop: 8 }]}>NEURAL SKILL TREE</Text>
            {skillTree.map((sk: any) => {
              const active = unlockedSkills.includes(sk.id);
              return (
                <View key={sk.id} style={styles.compRow}>
                  <NeuralGlyph symbol={sk.icon} size={24} color={active ? COLORS.success : COLORS.textSecondary} />
                  <View style={styles.flex1}>
                    <Text style={styles.itemName}>{sk.name.toUpperCase()}</Text>
                    <Text style={styles.compAbility}>{sk.effect}</Text>
                  </View>
                  {active ? (
                    <Text style={styles.equippedTag}>ACTIVE</Text>
                  ) : (
                    <TouchableOpacity style={styles.buyBtn} onPress={() => unlockSkillNode(sk.id)}>
                      <Text style={styles.actionTextDark}>{sk.cost} SHARDS</Text>
                    </TouchableOpacity>
                  )}
                </View>
              );
            })}
          </View>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 48 },
  container: {
    width: '100%',
    maxWidth: CONTENT_MAX_WIDTH,
    alignSelf: 'center',
    gap: 18,
    backgroundColor: COLORS.glass,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    borderRadius: RADIUS.xl,
    padding: 20,
    ...(Platform.OS === 'web'
      ? ({
          backdropFilter: 'blur(20px) saturate(1.25)',
          WebkitBackdropFilter: 'blur(20px) saturate(1.25)',
          boxShadow:
            'inset 0 1px 0 rgba(255,255,255,0.28), 0 24px 60px -24px rgba(30,28,20,0.45)',
        } as any)
      : {}),
  },
  flex1: { flex: 1 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingBottom: 14,
  },
  title: { fontSize: 28, fontWeight: '900', color: COLORS.textPrimary, letterSpacing: -0.6, marginTop: 2 },
  brainLabBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    borderRadius: RADIUS.lg,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  bannerKicker: { ...TYPE.micro, fontSize: 10, color: COLORS.primary },
  bannerTitle: { color: COLORS.textPrimary, fontSize: 16, fontWeight: '900', marginTop: 2 },
  bannerCta: { ...TYPE.micro, fontSize: 12, color: COLORS.primary, fontWeight: '900' },
  shardBox: { alignItems: 'flex-end' },
  shardsVal: { ...TYPE.mono, color: COLORS.volt, fontWeight: '900', fontSize: 22 },
  tabs: { flexDirection: 'row', borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.xs },
  tab: { flex: 1, paddingVertical: 11, alignItems: 'center', borderRightWidth: 1, borderRightColor: COLORS.border },
  tabActive: { backgroundColor: COLORS.primary },
  tabText: { ...TYPE.mono, color: COLORS.textSecondary, fontWeight: '800', fontSize: 11 },
  tabTextActive: { color: '#FFFFFF' },
  stack: { gap: 12 },
  miniBtn: {
    backgroundColor: COLORS.volt,
    borderRadius: RADIUS.xs,
    paddingVertical: 15,
    alignItems: 'center',
  },
  miniBtnText: { ...TYPE.mono, color: '#FFFFFF', fontWeight: '900', fontSize: 12, letterSpacing: 1.2 },
  avatarPreview: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    padding: 20,
    alignItems: 'center',
    gap: 12,
  },
  avatarOrb: {
    width: 72,
    height: 72,
    borderWidth: 2,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewTitle: { ...TYPE.mono, color: COLORS.cyan, fontSize: 12, fontWeight: '900', letterSpacing: 1.2 },
  genderRow: { flexDirection: 'row', gap: 8 },
  pillBtn: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.xs,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  pillActive: { borderColor: COLORS.primary, backgroundColor: 'rgba(255, 77, 46, 0.14)' },
  pillText: { ...TYPE.mono, color: COLORS.textPrimary, fontSize: 11, fontWeight: '700' },
  colorRow: { flexDirection: 'row', gap: 10 },
  colorDot: { width: 22, height: 22, borderRadius: 2 },
  colorActive: { borderWidth: 2, borderColor: '#fff' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  itemCard: {
    flexBasis: '47%',
    flexGrow: 1,
    minWidth: 160,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.xs,
    padding: 16,
    alignItems: 'center',
    gap: 6,
  },
  itemName: { color: COLORS.textPrimary, fontWeight: '900', fontSize: 13 },
  itemRarity: { ...TYPE.mono, color: COLORS.textMuted, fontSize: 10 },
  powerDesc: { color: COLORS.textSecondary, fontSize: 11, textAlign: 'center' },
  equippedTag: { ...TYPE.mono, color: COLORS.success, fontWeight: '900', fontSize: 10 },
  actionBtn: {
    backgroundColor: COLORS.cyan,
    borderRadius: RADIUS.xs,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  equippedBtn: { backgroundColor: 'transparent', borderWidth: 1, borderColor: COLORS.borderHighlight },
  buyBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.xs,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  actionTextDark: { ...TYPE.mono, color: '#FFFFFF', fontWeight: '900', fontSize: 10 },
  actionTextLight: { ...TYPE.mono, color: COLORS.textPrimary, fontWeight: '800', fontSize: 10 },
  compRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.xs,
    padding: 14,
  },
  compAbility: { color: COLORS.textSecondary, fontSize: 12, marginTop: 2 },
  compActions: { gap: 6, alignItems: 'flex-end' },
});

export default NeuralLabScreen;
