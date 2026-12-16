import React, { useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Animated, Platform } from 'react-native';
import MonolithPanel from '../../components/MonolithPanel';
import { COLORS, CONTENT_MAX_WIDTH, RADIUS, TYPE } from '../../theme';
import { soundEngine } from '../../utils/soundEngine';

export interface LabGameMeta {
  id: string;
  category: string;
  name: string;
  skill: string;
  objective: string;
  howToPlay: string;
  timed: boolean;
  durationSec: number;
  maxLevel: number;
  axes: string[];
}

export interface LabResultData {
  score: number;
  accuracy: number;
  stars: number;
  xpEarned: number;
  shardsEarned: number;
  isFirstClear: boolean;
  dailyBonusGranted?: boolean;
  tier?: string;
}

export const getLevelTierName = (lvl: number) => {
  if (lvl <= 5) return 'BEGINNER';
  if (lvl <= 10) return 'INTERMEDIATE';
  if (lvl <= 15) return 'ADVANCED';
  if (lvl <= 20) return 'EXPERT';
  if (lvl <= 25) return 'MASTER';
  return 'NEURAL MASTER';
};

interface GameShellProps {
  game: LabGameMeta;
  accent: string;
  environmentName: string;
  level: number;
  onSelectLevel: (lvl: number) => void;
  highestCleared: number;
  phase: 'briefing' | 'playing' | 'result';
  score: number;
  mistakes: number;
  timeLeft?: number | null;
  hintText?: string | null;
  hintsUsed: number;
  feedback?: { text: string; ok: boolean } | null;
  result: LabResultData | null;
  onStart: () => void;
  onHint?: () => void;
  onReplay: () => void;
  onNextLevel: () => void;
  onExit: () => void;
  children: React.ReactNode;
}

const GameShell: React.FC<GameShellProps> = ({
  game,
  accent,
  environmentName,
  level,
  onSelectLevel,
  highestCleared,
  phase,
  score,
  mistakes,
  timeLeft,
  hintText,
  hintsUsed,
  feedback,
  result,
  onStart,
  onHint,
  onReplay,
  onNextLevel,
  onExit,
  children,
}) => {
  const unlockedUpTo = Math.min(game.maxLevel || 30, Math.max(5, highestCleared + 1));
  const scorePop = useRef(new Animated.Value(1)).current;
  const mistakeShake = useRef(new Animated.Value(0)).current;
  const resultPop = useRef(new Animated.Value(0.85)).current;

  useEffect(() => {
    if (score > 0) {
      scorePop.setValue(1.24);
      Animated.spring(scorePop, { toValue: 1, friction: 5, tension: 140, useNativeDriver: true }).start();
    }
  }, [score, scorePop]);

  useEffect(() => {
    if (mistakes > 0) {
      Animated.sequence([
        Animated.timing(mistakeShake, { toValue: -7, duration: 45, useNativeDriver: true }),
        Animated.timing(mistakeShake, { toValue: 7, duration: 45, useNativeDriver: true }),
        Animated.timing(mistakeShake, { toValue: -4, duration: 40, useNativeDriver: true }),
        Animated.timing(mistakeShake, { toValue: 0, duration: 40, useNativeDriver: true }),
      ]).start();
    }
  }, [mistakes, mistakeShake]);

  useEffect(() => {
    if (phase === 'result') {
      resultPop.setValue(0.82);
      Animated.spring(resultPop, { toValue: 1, friction: 6, tension: 110, useNativeDriver: true }).start();
    }
  }, [phase, resultPop]);

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.scroll}>
      <View style={styles.container}>
        {/* Top Bar */}
        <View style={styles.topRow}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => {
              soundEngine.playNav();
              onExit();
            }}>
            <Text style={styles.backText}>← LAB</Text>
          </TouchableOpacity>

          <View style={styles.envBadge}>
            <View style={[styles.envDot, { backgroundColor: COLORS.mint }]} />
            <Text style={[styles.envText, { color: COLORS.mint }]}>
              {environmentName.toUpperCase()} · LVL {level} ({getLevelTierName(level)})
            </Text>
          </View>
        </View>

        {phase === 'briefing' && (
          <MonolithPanel style={styles.briefCard} accentColor={COLORS.mint}>
            <Text style={[TYPE.micro, { color: COLORS.mint }]}>{game.skill}</Text>
            <Text style={styles.gameTitle}>{game.name}</Text>
            <Text style={styles.objText}>{game.objective}</Text>

            <View style={styles.howBox}>
              <Text style={styles.howLabel}>HOW TO PLAY</Text>
              <Text style={styles.howBody}>{game.howToPlay}</Text>
              <Text style={styles.axesBody}>
                Trains: {game.axes.join(' · ')} {game.timed ? `· Timed (${game.durationSec}s)` : '· Untimed Precision'}
              </Text>
            </View>

            <View style={styles.levelSection}>
              <Text style={TYPE.micro}>SELECT LEVEL (1–{game.maxLevel})</Text>
              <View style={styles.levelGrid}>
                {Array.from({ length: 12 }, (_, idx) => {
                  // Show 12 key levels across 1..30 plus current unlocked window
                  const lvl = idx < 6 ? idx + 1 : Math.min(30, (idx - 4) * 3);
                  const locked = lvl > unlockedUpTo;
                  const active = lvl === level;
                  return (
                    <TouchableOpacity
                      key={lvl}
                      disabled={locked}
                      onPress={() => {
                        soundEngine.playButton();
                        onSelectLevel(lvl);
                      }}
                      style={[
                        styles.lvlPill,
                        active && { backgroundColor: COLORS.mint, borderColor: COLORS.mint },
                        locked && styles.lvlLocked,
                      ]}>
                      <Text style={[styles.lvlText, active && styles.lvlTextActive]}>
                        {locked ? `🔒${lvl}` : `L${lvl}`}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <TouchableOpacity
              style={[styles.startBtn, { backgroundColor: COLORS.mint }]}
              onPress={() => {
                soundEngine.playButton();
                onStart();
              }}>
              <Text style={styles.startText}>INITIATE LEVEL {level} →</Text>
            </TouchableOpacity>
          </MonolithPanel>
        )}

        {phase === 'playing' && (
          <MonolithPanel style={styles.playCard} accentColor={COLORS.mint}>
            {/* Telemetry Strip */}
            <View style={styles.hudRow}>
              <View style={styles.hudStat}>
                <Text style={styles.hudLabel}>SCORE</Text>
                <Animated.Text style={[styles.hudVal, { color: COLORS.mint, transform: [{ scale: scorePop }] }]}>
                  {score}
                </Animated.Text>
              </View>
              <Animated.View style={[styles.hudStat, { transform: [{ translateX: mistakeShake }] }]}>
                <Text style={styles.hudLabel}>ERRORS</Text>
                <Text style={[styles.hudVal, { color: mistakes > 0 ? COLORS.danger : COLORS.textPrimary }]}>{mistakes}</Text>
              </Animated.View>
              {typeof timeLeft === 'number' && (
                <View style={styles.hudStat}>
                  <Text style={styles.hudLabel}>TIME</Text>
                  <Text style={[styles.hudVal, { color: timeLeft <= 7 ? COLORS.danger : COLORS.volt }]}>{timeLeft}s</Text>
                </View>
              )}
              {onHint && (
                <TouchableOpacity
                  style={styles.hintBtn}
                  onPress={() => {
                    soundEngine.playButton();
                    onHint();
                  }}>
                  <Text style={styles.hintBtnText}>HINT ({hintsUsed})</Text>
                </TouchableOpacity>
              )}
            </View>

            {hintText ? (
              <View style={styles.hintBox}>
                <Text style={styles.hintBoxText}>💡 {hintText}</Text>
              </View>
            ) : null}

            {feedback ? (
              <View style={[styles.feedbackBar, { borderColor: feedback.ok ? COLORS.success : COLORS.danger }]}>
                <Text style={[styles.feedbackText, { color: feedback.ok ? COLORS.success : COLORS.danger }]}>
                  {feedback.text}
                </Text>
              </View>
            ) : null}

            <Animated.View style={[styles.stage, { transform: [{ translateX: mistakeShake }] }]}>
              {children}
            </Animated.View>
          </MonolithPanel>
        )}

        {phase === 'result' && result && (
          <Animated.View style={{ transform: [{ scale: resultPop }], width: '100%' }}>
          <MonolithPanel style={styles.resultCard} accentColor={accent}>
            <Text style={[TYPE.micro, { color: accent }]}>MODULE COMPLETE · LEVEL {level}</Text>
            <Text style={styles.starsRow}>
              {'★'.repeat(result.stars)}
              {'☆'.repeat(3 - result.stars)}
            </Text>
            <Text style={styles.resultScore}>{result.score} PTS</Text>
            <Text style={styles.resultMeta}>
              Accuracy {result.accuracy}% · +{result.xpEarned} XP · +{result.shardsEarned} Shards
            </Text>
            <Text style={styles.resultNote}>
              {result.dailyBonusGranted
                ? '🎯 Daily Brain Challenge Bonus Claimed!'
                : result.isFirstClear
                  ? '✨ First-Clear Level Reward Granted'
                  : 'Training Replay (First-clear shards already claimed)'}
            </Text>

            <View style={styles.resultBtns}>
              <TouchableOpacity
                style={[styles.startBtn, { backgroundColor: accent, flex: 1 }]}
                onPress={() => {
                  soundEngine.playButton();
                  onNextLevel();
                }}>
                <Text style={styles.startText}>
                  {level < (game.maxLevel || 30) ? `NEXT: LVL ${level + 1} →` : 'REPLAY MASTER →'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={() => {
                  soundEngine.playButton();
                  onReplay();
                }}>
                <Text style={styles.secondaryText}>REPLAY</Text>
              </TouchableOpacity>
            </View>
          </MonolithPanel>
          </Animated.View>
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
    gap: 14,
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
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 },
  backBtn: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  backText: { ...TYPE.micro, fontSize: 11, color: COLORS.textPrimary },
  envBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  envDot: { width: 8, height: 8, borderRadius: 4 },
  envText: { ...TYPE.micro, fontSize: 10 },
  briefCard: { gap: 14 },
  gameTitle: { ...TYPE.heading, fontSize: 28, color: COLORS.textPrimary },
  objText: { color: COLORS.textSecondary, fontSize: 14, lineHeight: 20 },
  howBox: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: 14,
    gap: 6,
  },
  howLabel: { ...TYPE.micro, fontSize: 10, color: COLORS.mint },
  howBody: { color: COLORS.textPrimary, fontSize: 13, lineHeight: 19 },
  axesBody: { ...TYPE.mono, color: COLORS.textSecondary, fontSize: 11, marginTop: 4 },
  levelSection: { gap: 8 },
  levelGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  lvlPill: {
    minWidth: 52,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: 'rgba(255, 255, 255, 0.09)',
    alignItems: 'center',
  },
  lvlLocked: { opacity: 0.4 },
  lvlText: { ...TYPE.mono, color: COLORS.textPrimary, fontSize: 12, fontWeight: '800' },
  lvlTextActive: { color: COLORS.darkInk, fontWeight: '900' },
  startBtn: {
    borderRadius: RADIUS.pill,
    paddingVertical: 14,
    paddingHorizontal: 22,
    alignItems: 'center',
  },
  startText: { color: COLORS.darkInk, fontSize: 13, fontWeight: '900', letterSpacing: 1 },
  playCard: { gap: 14 },
  hudRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  hudStat: { alignItems: 'flex-start' },
  hudLabel: { ...TYPE.micro, fontSize: 9, color: COLORS.textMuted },
  hudVal: { ...TYPE.mono, fontSize: 20, fontWeight: '900', color: COLORS.textPrimary },
  hintBtn: {
    borderWidth: 1,
    borderColor: COLORS.volt,
    backgroundColor: 'rgba(255, 184, 0, 0.12)',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  hintBtnText: { ...TYPE.micro, fontSize: 10, color: COLORS.volt },
  hintBox: {
    backgroundColor: 'rgba(255, 184, 0, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 184, 0, 0.35)',
    borderRadius: RADIUS.md,
    padding: 10,
  },
  hintBoxText: { color: COLORS.volt, fontSize: 12, fontWeight: '700' },
  feedbackBar: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
  },
  feedbackText: { fontSize: 12, fontWeight: '800' },
  stage: { alignItems: 'center', width: '100%', paddingVertical: 6 },
  resultCard: { alignItems: 'center', gap: 12, paddingVertical: 26 },
  starsRow: { fontSize: 32, color: COLORS.volt, letterSpacing: 4 },
  resultScore: { ...TYPE.display, fontSize: 44, color: COLORS.textPrimary },
  resultMeta: { ...TYPE.mono, color: COLORS.cyan, fontSize: 13, fontWeight: '800', textAlign: 'center' },
  resultNote: { color: COLORS.textSecondary, fontSize: 12, textAlign: 'center' },
  resultBtns: { flexDirection: 'row', gap: 10, width: '100%', maxWidth: 420, marginTop: 8 },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: COLORS.borderHighlight,
    borderRadius: RADIUS.pill,
    paddingVertical: 14,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: { ...TYPE.micro, color: COLORS.textPrimary },
});

export default GameShell;
