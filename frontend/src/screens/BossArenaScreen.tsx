import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Platform } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import MonolithPanel from '../components/MonolithPanel';
import { useOdyssey } from '../context/OdysseyContext';
import { COLORS, CONTENT_MAX_WIDTH, RADIUS, TYPE } from '../theme';
import { soundEngine } from '../utils/soundEngine';

const PHASE_NAMES = [
  'PHASE 01 // MEMORY ATTACK',
  'PHASE 02 // LOGIC ATTACK',
  'PHASE 03 // SPATIAL DISTORTION',
  'PHASE 04 // NEURAL OVERLOAD',
  'PHASE 05 // FINAL SYNCHRONIZATION',
];

const BossArenaScreen: React.FC = () => {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { completeBossBattle } = useOdyssey();

  const boss = route.params?.boss || {
    id: 'the_null',
    name: 'THE NULL',
    title: 'Corruptor of the Neural Network',
    maxHp: 1000,
    accent: COLORS.danger,
  };

  const [phase, setPhase] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [bossHp, setBossHp] = useState<number>(boss.maxHp);
  const [playerHp, setPlayerHp] = useState(100);
  const [status, setStatus] = useState<'intro' | 'fighting' | 'victory' | 'defeat'>('intro');
  const [rewardInfo, setRewardInfo] = useState<any>(null);
  const [feedback, setFeedback] = useState<string>('');
  const startTimeRef = useRef(Date.now());

  // Phase 1: Memory Matrix (3x3)
  const [p1Targets, setP1Targets] = useState<number[]>([0, 4, 8]);
  const [p1Picked, setP1Picked] = useState<number[]>([]);
  const [p1Show, setP1Show] = useState(true);

  // Phase 2: Logic Circuit (A AND B AND (C XOR D))
  const [p2Switches, setP2Switches] = useState([false, false, false, false]);

  const initPhase1 = () => {
    const s = new Set<number>();
    while (s.size < 3) s.add(Math.floor(Math.random() * 9));
    setP1Targets(Array.from(s));
    setP1Picked([]);
    setP1Show(true);
    setTimeout(() => setP1Show(false), 1800);
  };

  const beginBattle = () => {
    soundEngine.playBossIntro();
    startTimeRef.current = Date.now();
    setBossHp(boss.maxHp);
    setPlayerHp(100);
    setPhase(1);
    setFeedback('');
    setP2Switches([false, false, false, false]);
    setStatus('fighting');
    initPhase1();
  };

  const finishBattle = async (victory: boolean, phasesCleared: number) => {
    setStatus(victory ? 'victory' : 'defeat');
    if (victory) soundEngine.playBossDefeat();
    else soundEngine.playDefeat();
    const res = await completeBossBattle({
      bossId: boss.id,
      victory,
      damageDealt: boss.maxHp - bossHp,
      phasesCleared,
      timeMs: Date.now() - startTimeRef.current,
    });
    setRewardInfo(res);
  };

  const strikeBoss = () => {
    soundEngine.playMatch(3);
    const dmg = Math.ceil(boss.maxHp / 5);
    const nextHp = Math.max(0, bossHp - dmg);
    setBossHp(nextHp);
    setFeedback('DIRECT COGNITIVE STRIKE!');
    if (phase === 5 || nextHp <= 0) {
      finishBattle(true, 5);
    } else {
      setPhase((phase + 1) as 1 | 2 | 3 | 4 | 5);
    }
  };

  const takeBossDamage = (msg: string) => {
    soundEngine.playBossAttack();
    setFeedback(msg);
    const nextHp = Math.max(0, playerHp - 25);
    setPlayerHp(nextHp);
    if (nextHp <= 0) {
      finishBattle(false, phase - 1);
    }
  };

  useEffect(() => {
    if (status === 'intro') soundEngine.playBossIntro();
  }, [status]);

  const hpPct = Math.max(0, Math.round((bossHp / boss.maxHp) * 100));
  const bossAccent = boss.accent || COLORS.danger;

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.scroll}>
      <View style={styles.container}>
        <MonolithPanel style={styles.bossCard} accentColor={bossAccent}>
          <View style={styles.headerRow}>
            <View style={styles.headerLeft}>
              <TouchableOpacity
                style={styles.backPill}
                onPress={() => navigation.goBack()}>
                <Text style={styles.backPillText}>← Exit</Text>
              </TouchableOpacity>
              <Text style={[styles.bossTag, { color: bossAccent }]}>5-PHASE COGNITIVE BOSS · PHASE 0{phase}/05</Text>
              <Text style={styles.bossName}>{boss.name}</Text>
              <Text style={styles.bossTitle}>{boss.title}</Text>
            </View>
            <View style={[styles.threatBadge, { borderColor: bossAccent }]}>
              <Text style={[styles.threatCode, { color: bossAccent }]}>
                {status === 'fighting' ? 'ACTIVE' : status.toUpperCase()}
              </Text>
            </View>
          </View>

          <View style={styles.telemetryGrid}>
            <View style={styles.hpWrap}>
              <View style={styles.hpLabelRow}>
                <Text style={styles.hpLabel}>GUARDIAN INTEGRITY</Text>
                <Text style={styles.hpValue}>{bossHp} / {boss.maxHp}</Text>
              </View>
              <View style={styles.hpTrack}>
                <View style={[styles.hpFill, { width: `${hpPct}%`, backgroundColor: bossAccent }]} />
              </View>
            </View>

            <View style={styles.hpWrap}>
              <View style={styles.hpLabelRow}>
                <Text style={styles.hpLabel}>EXPLORER SHIELD</Text>
                <Text style={[styles.hpValue, { color: playerHp <= 25 ? COLORS.danger : COLORS.primary }]}>{playerHp}%</Text>
              </View>
              <View style={styles.hpTrack}>
                <View style={[styles.hpFill, { width: `${playerHp}%`, backgroundColor: playerHp <= 25 ? COLORS.danger : COLORS.primary }]} />
              </View>
            </View>
          </View>
        </MonolithPanel>

        {status === 'intro' && (
          <MonolithPanel style={styles.centerCard}>
            <Text style={styles.kicker}>5-PHASE COGNITIVE OVERRIDE</Text>
            <Text style={styles.phaseTitle}>Outthink {boss.name}</Text>
            <Text style={styles.desc}>
              Defeat the Guardian across 5 distinct brain domains: Memory Matrix, Logic Circuit, Spatial Rotation,
              Calculation Overload, and Final Synchronization.
            </Text>
            <View style={styles.btnRow}>
              <TouchableOpacity style={styles.primaryBtn} onPress={beginBattle}>
                <Text style={styles.primaryBtnText}>ENGAGE {boss.name} →</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.secondaryBtn} onPress={() => navigation.goBack()}>
                <Text style={styles.secondaryBtnText}>ABORT</Text>
              </TouchableOpacity>
            </View>
          </MonolithPanel>
        )}

        {status === 'fighting' && (
          <MonolithPanel style={styles.centerCard}>
            <Text style={styles.kicker}>{PHASE_NAMES[phase - 1]}</Text>
            {feedback ? <Text style={styles.feedbackText}>{feedback}</Text> : null}

            {phase === 1 && (
              <>
                <Text style={styles.desc}>
                  {p1Show ? 'Memorize the 3 corrupted nodes…' : `Restore all 3 nodes (${p1Picked.length}/3)`}
                </Text>
                <View style={styles.grid3x3}>
                  {Array.from({ length: 9 }, (_, idx) => {
                    const lit = (p1Show && p1Targets.includes(idx)) || p1Picked.includes(idx);
                    return (
                      <TouchableOpacity
                        key={idx}
                        disabled={p1Show || p1Picked.includes(idx)}
                        style={[styles.cell, lit && styles.cellLit]}
                        onPress={() => {
                          if (p1Targets.includes(idx)) {
                            soundEngine.playFlip();
                            const next = [...p1Picked, idx];
                            setP1Picked(next);
                            if (next.length === 3) strikeBoss();
                          } else {
                            takeBossDamage('MEMORY CORRUPTION HIT (-25% SHIELD)');
                          }
                        }}>
                        <Text style={styles.cellTxt}>{idx + 1}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </>
            )}

            {phase === 2 && (
              <>
                <Text style={styles.desc}>Energize Circuit: A AND B AND (C XOR D)</Text>
                <View style={styles.rowGap}>
                  {['A', 'B', 'C', 'D'].map((lbl, idx) => (
                    <TouchableOpacity
                      key={lbl}
                      style={[styles.switchBtn, p2Switches[idx] && styles.switchOn]}
                      onPress={() => {
                        soundEngine.playFlip();
                        const next = p2Switches.map((v, i) => (i === idx ? !v : v));
                        setP2Switches(next);
                        if (next[0] && next[1] && next[2] !== next[3]) {
                          strikeBoss();
                        }
                      }}>
                      <Text style={styles.cellTxt}>{lbl}: {p2Switches[idx] ? '1' : '0'}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}

            {phase === 3 && (
              <>
                <Text style={styles.desc}>
                  Spatial Distortion: An arrow points EAST (→). Rotate 90° Counter-Clockwise twice (180°). Where does it point?
                </Text>
                <View style={styles.rowGap}>
                  {['NORTH ↑', 'WEST ←', 'SOUTH ↓'].map(dir => (
                    <TouchableOpacity
                      key={dir}
                      style={styles.optBtn}
                      onPress={() => {
                        if (dir === 'WEST ←') strikeBoss();
                        else takeBossDamage('SPATIAL DISORIENTATION (-25% SHIELD)');
                      }}>
                      <Text style={styles.cellTxt}>{dir}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}

            {phase === 4 && (
              <>
                <Text style={styles.desc}>Neural Overload: Solve (8 × 6) - (3 × 4) = ?</Text>
                <View style={styles.rowGap}>
                  {['32', '36', '42', '48'].map(ans => (
                    <TouchableOpacity
                      key={ans}
                      style={styles.optBtn}
                      onPress={() => {
                        if (ans === '36') strikeBoss();
                        else takeBossDamage('OVERLOAD FEEDBACK (-25% SHIELD)');
                      }}>
                      <Text style={styles.cellTxt}>{ans}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}

            {phase === 5 && (
              <>
                <Text style={styles.desc}>
                  Final Synchronization: If P is TRUE, Q is FALSE, and R = (P XOR Q), what is (R AND P)?
                </Text>
                <View style={styles.rowGap}>
                  {['TRUE (PURGE NULL)', 'FALSE'].map(ans => (
                    <TouchableOpacity
                      key={ans}
                      style={styles.optBtn}
                      onPress={() => {
                        if (ans.startsWith('TRUE')) strikeBoss();
                        else takeBossDamage('SYNCHRONIZATION FAILED (-25% SHIELD)');
                      }}>
                      <Text style={styles.cellTxt}>{ans}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}
          </MonolithPanel>
        )}

        {(status === 'victory' || status === 'defeat') && (
          <MonolithPanel style={styles.centerCard}>
            <Text style={[styles.kicker, { color: status === 'victory' ? COLORS.primary : COLORS.danger }]}>
              {status === 'victory' ? 'OVERRIDE COMPLETE' : 'SIGNAL LOST'}
            </Text>
            <Text style={styles.resultNumeral}>{status === 'victory' ? 'VICTORY' : 'SEVERED'}</Text>
            <Text style={styles.phaseTitle}>
              {status === 'victory' ? `${boss.name} Neutralized` : 'Neural Link Severed'}
            </Text>
            {rewardInfo && (
              <View style={styles.rewardBox}>
                <Text style={styles.rewardText}>
                  +{rewardInfo.xpEarned} XP · +{rewardInfo.shardsEarned} SHARDS
                  {rewardInfo.rewardTitle ? ` · TITLE: ${rewardInfo.rewardTitle}` : ''}
                </Text>
              </View>
            )}
            <View style={styles.btnRow}>
              <TouchableOpacity style={styles.primaryBtn} onPress={beginBattle}>
                <Text style={styles.primaryBtnText}>REMATCH →</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.secondaryBtn} onPress={() => navigation.goBack()}>
                <Text style={styles.secondaryBtnText}>RETURN TO BASE</Text>
              </TouchableOpacity>
            </View>
          </MonolithPanel>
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
    gap: 16,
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
  bossCard: { gap: 14 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
  headerLeft: { flex: 1, gap: 4 },
  backPill: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 14,
    paddingVertical: 7,
    marginBottom: 6,
  },
  backPillText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  bossTag: { ...TYPE.micro },
  bossName: { ...TYPE.heading, color: COLORS.textPrimary, fontSize: 26 },
  bossTitle: { color: COLORS.textSecondary, fontSize: 13 },
  threatBadge: {
    borderWidth: 1,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: COLORS.surfaceSolid,
  },
  threatCode: { ...TYPE.micro, fontWeight: '800' },
  telemetryGrid: { gap: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: COLORS.border },
  hpWrap: { gap: 5 },
  hpLabelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  hpLabel: { ...TYPE.micro, color: COLORS.textSecondary },
  hpValue: { ...TYPE.mono, color: COLORS.textPrimary, fontSize: 12, fontWeight: '800' },
  hpTrack: {
    height: 7,
    backgroundColor: COLORS.surfaceSolid,
    borderRadius: 4,
    overflow: 'hidden',
  },
  hpFill: { height: '100%' },
  centerCard: { alignItems: 'center', gap: 16, padding: 24 },
  kicker: { ...TYPE.micro, color: COLORS.cyan },
  phaseTitle: { ...TYPE.heading, color: COLORS.textPrimary, fontSize: 20, textAlign: 'center' },
  desc: { color: COLORS.textSecondary, fontSize: 13, textAlign: 'center', lineHeight: 20, maxWidth: 520 },
  feedbackText: { ...TYPE.micro, color: COLORS.volt, textAlign: 'center' },
  grid3x3: { flexDirection: 'row', flexWrap: 'wrap', width: 210, gap: 8 },
  cell: {
    width: 64,
    height: 64,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceSolid,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellLit: { borderColor: COLORS.primary, backgroundColor: 'rgba(0, 255, 163, 0.2)' },
  cellTxt: { ...TYPE.mono, color: COLORS.textPrimary, fontSize: 14, fontWeight: '900' },
  rowGap: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' },
  switchBtn: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceSolid,
  },
  switchOn: { borderColor: COLORS.primary, backgroundColor: 'rgba(0, 255, 163, 0.16)' },
  optBtn: {
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.borderHighlight,
    backgroundColor: COLORS.surfaceElevated,
  },
  resultNumeral: { ...TYPE.display, fontSize: 40, color: COLORS.textPrimary },
  rewardBox: {
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: COLORS.surfaceSolid,
  },
  rewardText: { ...TYPE.mono, color: COLORS.primary, fontWeight: '800', fontSize: 13, textAlign: 'center' },
  btnRow: { flexDirection: 'row', gap: 10, width: '100%', maxWidth: 420 },
  primaryBtn: {
    flex: 1,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.pill,
    paddingVertical: 14,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  primaryBtnText: { ...TYPE.micro, color: '#FFFFFF', fontWeight: '900', fontSize: 12 },
  secondaryBtn: {
    flex: 1,
    backgroundColor: COLORS.surfaceSolid,
    borderWidth: 1,
    borderColor: COLORS.borderHighlight,
    borderRadius: RADIUS.pill,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  secondaryBtnText: { ...TYPE.micro, color: COLORS.textPrimary, fontWeight: '800', fontSize: 12 },
});

export default BossArenaScreen;
