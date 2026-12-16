import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, TextInput, StyleSheet, ScrollView, Platform } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import MonolithPanel from '../components/MonolithPanel';
import GameShell, { LabGameMeta, LabResultData } from '../games/shared/GameShell';
import MemoryLabGame from '../games/memory/MemoryLabGame';
import LogicLabGame from '../games/logic/LogicLabGame';
import SpatialLabGame from '../games/spatial/SpatialLabGame';
import NumberLabGame from '../games/number/NumberLabGame';
import AttentionLabGame from '../games/attention/AttentionLabGame';
import StrategyLabGame from '../games/strategy/StrategyLabGame';
import HybridLabGame from '../games/hybrid/HybridLabGame';
import { useOdyssey } from '../context/OdysseyContext';
import { COLORS, CONTENT_MAX_WIDTH, RADIUS, TYPE } from '../theme';
import { soundEngine } from '../utils/soundEngine';

const MiniGamesScreen: React.FC = () => {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { brainLab, completeLabLevel, refreshLabCatalog } = useOdyssey();

  const categories = brainLab.categories || [];
  const games: LabGameMeta[] = (brainLab.games || []).filter((g: any) => g.enabled !== false);
  const dailyChallenges = brainLab.dailyChallenges || [];
  const labProgress = brainLab.labProgress || {};
  const dailyCompleted = brainLab.dailyCompleted || [];

  const [selectedCat, setSelectedCat] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [activeGame, setActiveGame] = useState<LabGameMeta | null>(null);
  const [activeDailyId, setActiveDailyId] = useState<string | null>(null);
  const [level, setLevel] = useState(1);
  const [phase, setPhase] = useState<'briefing' | 'playing' | 'result'>('briefing');
  const [score, setScore] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [hintSignal, setHintSignal] = useState(0);
  const [hintText, setHintText] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ text: string; ok: boolean } | null>(null);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [result, setResult] = useState<LabResultData | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef(Date.now());
  const handledParamRef = useRef<string | null>(null);

  useEffect(() => {
    refreshLabCatalog();
  }, [refreshLabCatalog]);

  useEffect(() => {
    const paramGameId = route.params?.gameId;
    const paramKey = paramGameId ? `${paramGameId}:${route.params?.level || 1}:${route.params?.dailyId || ''}` : null;
    if (paramGameId && paramKey && handledParamRef.current !== paramKey && games.length > 0) {
      const found = games.find(g => g.id === paramGameId);
      if (found) {
        handledParamRef.current = paramKey;
        openGame(found, route.params?.level || 1, route.params?.dailyId || null);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.params?.gameId, route.params?.level, route.params?.dailyId, games.length]);

  useEffect(() => {
    if (phase === 'playing' && activeGame?.timed) {
      timerRef.current = setInterval(() => {
        setTimeLeft(t => (typeof t === 'number' && t > 0 ? t - 1 : 0));
      }, 1000);
      return () => {
        if (timerRef.current) clearInterval(timerRef.current);
      };
    }
    return undefined;
  }, [phase, activeGame?.id, activeGame?.timed]);

  useEffect(() => {
    if (phase === 'playing' && activeGame?.timed && timeLeft === 0) {
      handleComplete(Math.max(55, Math.min(95, 85 - mistakes * 8)));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, activeGame?.timed, timeLeft]);

  const openGame = (game: LabGameMeta, targetLvl?: number, dailyId: string | null = null) => {
    soundEngine.playButton();
    const prog = labProgress[game.id];
    const startLvl = targetLvl || Math.min(game.maxLevel || 30, (prog?.highestLevel || 0) + 1);
    setActiveGame(game);
    setActiveDailyId(dailyId);
    setLevel(startLvl);
    setPhase('briefing');
    setScore(0);
    setMistakes(0);
    setHintsUsed(0);
    setHintText(null);
    setFeedback(null);
    setResult(null);
  };

  const startLevel = (lvlToRun = level) => {
    if (!activeGame) return;
    if (timerRef.current) clearInterval(timerRef.current);
    setLevel(lvlToRun);
    setScore(0);
    setMistakes(0);
    setHintsUsed(0);
    setHintText(null);
    setFeedback(null);
    setTimeLeft(activeGame.timed ? activeGame.durationSec : null);
    startTimeRef.current = Date.now();
    setPhase('playing');
  };

  const handleComplete = async (accuracy: number) => {
    if (!activeGame || phase !== 'playing') return;
    if (timerRef.current) clearInterval(timerRef.current);
    setPhase('result');
    soundEngine.playVictory();
    const penaltyFactor = Math.max(0.5, 1 - hintsUsed * 0.15);
    const finalScore = Math.max(50, Math.round(score * penaltyFactor));
    try {
      const res = await completeLabLevel({
        gameId: activeGame.id,
        level,
        score: finalScore,
        accuracy,
        hintsUsed,
        mistakes,
        timeMs: Date.now() - startTimeRef.current,
        dailyId: activeDailyId,
      });
      setResult({
        score: finalScore,
        accuracy,
        stars: res.stars || 2,
        xpEarned: res.xpEarned || 60,
        shardsEarned: res.shardsEarned || 12,
        isFirstClear: Boolean(res.isFirstClear),
        dailyBonusGranted: Boolean(res.dailyBonusGranted),
        tier: res.tier,
      });
    } catch {
      setResult({
        score: finalScore,
        accuracy,
        stars: 2,
        xpEarned: 50,
        shardsEarned: 10,
        isFirstClear: true,
      });
    }
  };

  if (activeGame) {
    const catMeta = categories.find((c: any) => c.id === activeGame.category);
    const accent = catMeta?.accent || COLORS.primary;
    const envName = catMeta?.environment || activeGame.category;
    const prog = labProgress[activeGame.id] || {};

    const playProps = {
      gameId: activeGame.id,
      level,
      hintSignal,
      onScoreDelta: (delta: number) => setScore(s => s + delta),
      onMistake: () => setMistakes(m => m + 1),
      onHintText: (txt: string) => setHintText(txt),
      onFeedback: (text: string, ok: boolean) => setFeedback({ text, ok }),
      onComplete: handleComplete,
    };

    return (
      <GameShell
        game={activeGame}
        accent={accent}
        environmentName={envName}
        level={level}
        onSelectLevel={setLevel}
        highestCleared={prog.highestLevel || 0}
        phase={phase}
        score={score}
        mistakes={mistakes}
        timeLeft={timeLeft}
        hintText={hintText}
        hintsUsed={hintsUsed}
        feedback={feedback}
        result={result}
        onStart={() => startLevel(level)}
        onHint={() => {
          setHintsUsed(h => h + 1);
          setHintSignal(s => s + 1);
        }}
        onReplay={() => startLevel(level)}
        onNextLevel={() => {
          const next = Math.min(activeGame.maxLevel || 30, level + 1);
          startLevel(next);
        }}
        onExit={() => {
          if (timerRef.current) clearInterval(timerRef.current);
          setActiveGame(null);
        }}>
        {activeGame.category === 'memory' && <MemoryLabGame {...playProps} />}
        {activeGame.category === 'logic' && <LogicLabGame {...playProps} />}
        {activeGame.category === 'spatial' && <SpatialLabGame {...playProps} />}
        {activeGame.category === 'number' && <NumberLabGame {...playProps} />}
        {activeGame.category === 'attention' && <AttentionLabGame {...playProps} />}
        {activeGame.category === 'strategy' && <StrategyLabGame {...playProps} />}
        {activeGame.category === 'hybrid' && <HybridLabGame {...playProps} />}
      </GameShell>
    );
  }

  const filteredGames = games.filter(g => {
    const matchesCat = selectedCat === 'all' || g.category === selectedCat;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      g.name.toLowerCase().includes(q) ||
      g.skill.toLowerCase().includes(q) ||
      g.category.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.scroll}>
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backPill}
            onPress={() => {
              soundEngine.playNav();
              navigation.goBack();
            }}>
            <Text style={styles.backPillText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.kicker}>COGNITIVE ADVENTURE PLATFORM // 35 INTERACTIVE GAMES</Text>
          <Text style={styles.title}>Neural Brain Lab</Text>
          <Text style={styles.sub}>
            Master 6 cognitive disciplines and Hybrid Gauntlets across 30 progressive levels each.
          </Text>
        </View>

        {/* Daily Brain Challenges */}
        {dailyChallenges.length > 0 && (
          <MonolithPanel style={styles.dailyPanel} accentColor={COLORS.volt}>
            <View style={styles.dailyHeader}>
              <Text style={[TYPE.micro, { color: COLORS.volt }]}>DAILY BRAIN CHALLENGES</Text>
              <Text style={styles.dailyCount}>
                {dailyCompleted.length}/{dailyChallenges.length} COMPLETED
              </Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dailyRow}>
              {dailyChallenges.map((dc: any) => {
                const done = dailyCompleted.includes(dc.dailyId);
                const gameObj = games.find(g => g.id === dc.gameId);
                return (
                  <TouchableOpacity
                    key={dc.dailyId}
                    disabled={!gameObj}
                    onPress={() => gameObj && openGame(gameObj, dc.targetLevel, dc.dailyId)}
                    style={[styles.dailyCard, done && styles.dailyCardDone]}>
                    <Text style={styles.dailyCat}>{dc.category.toUpperCase()} · L{dc.targetLevel}</Text>
                    <Text style={styles.dailyName}>{dc.name}</Text>
                    <Text style={styles.dailyReward}>
                      {done ? '✓ BONUS CLAIMED' : `+${dc.bonusXp} XP · +${dc.bonusShards} SHARDS`}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </MonolithPanel>
        )}

        {/* Search & Category Filter */}
        <TextInput
          style={styles.searchInput}
          placeholder="Search brain games, skills, or categories…"
          placeholderTextColor={COLORS.textMuted}
          value={search}
          onChangeText={setSearch}
        />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catRow}>
          <TouchableOpacity
            style={[styles.catPill, selectedCat === 'all' && styles.catPillActive]}
            onPress={() => setSelectedCat('all')}>
            <Text style={[styles.catText, selectedCat === 'all' && styles.catTextActive]}>ALL ({games.length})</Text>
          </TouchableOpacity>
          {categories.map((cat: any) => {
            const active = selectedCat === cat.id;
            return (
              <TouchableOpacity
                key={cat.id}
                style={[styles.catPill, active && { backgroundColor: cat.accent, borderColor: cat.accent }]}
                onPress={() => {
                  soundEngine.playButton();
                  setSelectedCat(cat.id);
                }}>
                <Text style={[styles.catText, active && styles.catTextActive]}>
                  {cat.code} {cat.name.toUpperCase()}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Game Discovery Grid */}
        <View style={styles.gameGrid}>
          {filteredGames.map(g => {
            const cat = categories.find((c: any) => c.id === g.category);
            const accent = cat?.accent || COLORS.primary;
            const prog = labProgress[g.id];
            return (
              <MonolithPanel key={g.id} style={styles.gameCard} accentColor={accent}>
                <View style={styles.cardTop}>
                  <Text style={[styles.cardCat, { color: accent }]}>
                    {cat?.name?.toUpperCase() || g.category.toUpperCase()}
                  </Text>
                  <Text style={styles.cardBest}>
                    {prog?.highestLevel ? `LVL ${prog.highestLevel}/30` : 'NEW'}
                  </Text>
                </View>
                <Text style={styles.cardTitle}>{g.name}</Text>
                <Text style={styles.cardSkill}>{g.skill}</Text>
                <Text style={styles.cardDesc} numberOfLines={2}>{g.objective}</Text>
                <View style={styles.cardFooter}>
                  <Text style={styles.cardMeta}>
                    {g.timed ? `⏱ ${g.durationSec}s` : '♟ Strategic'} · Best {prog?.bestScore || 0}
                  </Text>
                  <TouchableOpacity
                    style={[styles.launchBtn, { backgroundColor: accent }]}
                    onPress={() => openGame(g)}>
                    <Text style={styles.launchText}>PLAY →</Text>
                  </TouchableOpacity>
                </View>
              </MonolithPanel>
            );
          })}
        </View>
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
  header: { gap: 4 },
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
  kicker: { ...TYPE.micro, color: COLORS.primary },
  title: { ...TYPE.heading, fontSize: 28, color: COLORS.textPrimary },
  sub: { color: COLORS.textSecondary, fontSize: 13 },
  dailyPanel: { gap: 10 },
  dailyHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dailyCount: { ...TYPE.mono, fontSize: 11, color: COLORS.volt, fontWeight: '800' },
  dailyRow: { gap: 10 },
  dailyCard: {
    width: 195,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: 12,
    gap: 4,
  },
  dailyCardDone: { borderColor: COLORS.primary, opacity: 0.78 },
  dailyCat: { ...TYPE.micro, fontSize: 9, color: COLORS.cyan },
  dailyName: { color: COLORS.textPrimary, fontSize: 14, fontWeight: '800' },
  dailyReward: { ...TYPE.mono, fontSize: 10, color: COLORS.volt, fontWeight: '800' },
  searchInput: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 18,
    paddingVertical: 12,
    color: COLORS.textPrimary,
    fontSize: 13,
  },
  catRow: { gap: 8, paddingVertical: 2 },
  catPill: {
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  catPillActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  catText: { ...TYPE.micro, fontSize: 10, color: COLORS.textSecondary },
  catTextActive: { color: '#FFFFFF', fontWeight: '900' },
  gameGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  gameCard: { flex: 1, minWidth: 270, gap: 8 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardCat: { ...TYPE.micro, fontSize: 10 },
  cardBest: { ...TYPE.mono, fontSize: 10, color: COLORS.volt, fontWeight: '800' },
  cardTitle: { ...TYPE.heading, fontSize: 18, color: COLORS.textPrimary },
  cardSkill: { color: COLORS.cyan, fontSize: 12, fontWeight: '700' },
  cardDesc: { color: COLORS.textSecondary, fontSize: 12, lineHeight: 17, minHeight: 34 },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  cardMeta: { ...TYPE.mono, fontSize: 11, color: COLORS.textMuted },
  launchBtn: { borderRadius: RADIUS.pill, paddingHorizontal: 16, paddingVertical: 8 },
  launchText: { color: '#FFFFFF', fontSize: 11, fontWeight: '900', letterSpacing: 0.8 },
});

export default MiniGamesScreen;
