import React, { useEffect, useState, useMemo, useRef } from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet, ScrollView, Platform } from 'react-native';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { API_BASE } from '../config';
import CognitiveProfile from './CognitiveProfile';
import { COLORS, RADIUS, TYPE } from '../theme';
import { Difficulty, FlipLogEntry } from '../hooks/useGame';

interface ResultModalProps {
  visible: boolean;
  score: number;
  moves: number;
  time: number;
  elapsedMs?: number;
  difficulty: Difficulty;
  flipLog: FlipLogEntry[];
  challengeId?: string | null;
  sectorId?: string | null;
  sectorName?: string | null;
  onPlayAgain: () => void;
  onExit: () => void;
}

const ResultModal: React.FC<ResultModalProps> = ({
  visible,
  score,
  moves,
  time,
  elapsedMs = 0,
  difficulty,
  flipLog,
  challengeId = null,
  sectorId = null,
  sectorName = null,
  onPlayAgain,
  onExit,
}) => {
  const { authHeaders, addToast, refreshProfile } = useAuth();
  const [serverAnalytics, setServerAnalytics] = useState<any>(null);
  const [sectorResult, setSectorResult] = useState<{ starsEarned: number; shardsEarned: number } | null>(null);
  const [saving, setSaving] = useState(true);
  const savedRef = useRef(false);

  const fallbackProfile = useMemo(() => ({
    spatialAccuracy: Math.min(100, Math.max(30, Math.round(100 - (moves - flipLog.length / 4) * 5))),
    recallSpeed: Math.min(100, Math.max(35, Math.round(105 - time * 0.7))),
    retention: Math.min(100, Math.max(35, Math.round(100 - (moves / Math.max(1, flipLog.length / 2)) * 12))),
    attentionFocus: Math.min(100, Math.max(30, Math.round(120 - time * 0.8))),
    stressResilience: Math.min(100, Math.max(40, 88 - Math.max(0, moves - flipLog.length / 2) * 3)),
  }), [moves, time, flipLog.length]);

  useEffect(() => {
    if (!visible) {
      savedRef.current = false;
      return;
    }
    if (savedRef.current) {
      return;
    }
    savedRef.current = true;

    const saveSession = async () => {
      try {
        const { data } = await axios.post(
          `${API_BASE}/game/session`,
          { difficulty, moves, timeSpent: time, score, flipLog },
          authHeaders(),
        );
        if (data.success) {
          if (data.session?.aiAnalytics) {
            setServerAnalytics(data.session.aiAnalytics);
          }
          data.newAchievements?.forEach((a: any) => {
            if (a) {
              addToast(`ACHIEVEMENT: ${a.name}`, 'achievement', 5000);
            }
          });
          refreshProfile();
        }
      } catch (err: any) {
        console.warn('Could not save session:', err.message);
      }

      if (sectorId) {
        try {
          const { data } = await axios.post(
            `${API_BASE}/expeditions/complete`,
            { sectorId, timeMs: elapsedMs || time * 1000 },
            authHeaders(),
          );
          if (data.success) {
            setSectorResult({ starsEarned: data.starsEarned, shardsEarned: data.shardsEarned });
            addToast(`+${data.shardsEarned} Neural Shards earned`, 'success', 4500);
          }
        } catch (err: any) {
          console.warn('Could not save sector progress:', err.message);
        }
      }

      if (challengeId) {
        try {
          const { data } = await axios.post(
            `${API_BASE}/challenges/${challengeId}/complete`,
            { timeSpent: time, moves },
            authHeaders(),
          );
          addToast(data.message, data.success ? 'success' : 'warning', 5000);
          if (data.success) {
            refreshProfile();
          }
        } catch (err: any) {
          console.warn('Could not submit challenge completion:', err.message);
        }
      }
      setSaving(false);
    };

    saveSession();
  }, [visible, difficulty, moves, time, elapsedMs, score, flipLog, challengeId, sectorId, authHeaders, addToast, refreshProfile]);

  const getGrade = () => {
    if (score >= 1800) return { label: 'S', color: COLORS.volt };
    if (score >= 1200) return { label: 'A', color: COLORS.success };
    if (score >= 700) return { label: 'B', color: COLORS.cyan };
    if (score >= 300) return { label: 'C', color: COLORS.primary };
    return { label: 'D', color: COLORS.textSecondary };
  };

  const grade = getGrade();
  const formatTime = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <ScrollView contentContainerStyle={styles.scrollCenter} style={styles.modalScroll}>
          <View style={styles.box}>
            <Text style={TYPE.micro}>{`${difficulty.toUpperCase()} // DEBRIEF`}</Text>
            <Text style={styles.title}>{sectorName ? `${sectorName.toUpperCase()} CLEARED` : 'MATRIX COMPLETE'}</Text>

            {sectorResult && (
              <View style={styles.sectorBanner}>
                <Text style={styles.starsText}>
                  {'◆ '.repeat(sectorResult.starsEarned)}
                  {'◇ '.repeat(3 - sectorResult.starsEarned)}
                </Text>
                <Text style={styles.shardsText}>+{sectorResult.shardsEarned} SHARDS</Text>
              </View>
            )}

            <View style={styles.statsRow}>
              <View style={styles.statBox}>
                <Text style={styles.statVal}>{score}</Text>
                <Text style={TYPE.micro}>SCORE</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statVal}>{formatTime(time)}</Text>
                <Text style={TYPE.micro}>TIME</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statVal}>{moves}</Text>
                <Text style={TYPE.micro}>MOVES</Text>
              </View>
              <View style={[styles.statBox, { borderColor: grade.color }]}>
                <Text style={[styles.statVal, { color: grade.color }]}>{grade.label}</Text>
                <Text style={TYPE.micro}>GRADE</Text>
              </View>
            </View>

            <CognitiveProfile
              profile={serverAnalytics?.cognitiveProfile || fallbackProfile}
              calibration={serverAnalytics?.calibration || null}
              frictionMap={serverAnalytics?.frictionMap || {}}
            />

            <View style={styles.btnRow}>
              <TouchableOpacity style={[styles.btn, styles.btnPrimary]} onPress={onPlayAgain}>
                <Text style={styles.btnTextDark}>REPLAY</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.btn, styles.btnSecondary]} onPress={onExit}>
                <Text style={styles.btnTextLight}>CONTINUE →</Text>
              </TouchableOpacity>
            </View>
            {saving && <Text style={styles.savingText}>SYNCING TELEMETRY…</Text>}
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.65)' },
  modalScroll: { flex: 1 },
  scrollCenter: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 18 },
  box: {
    width: '100%',
    maxWidth: 520,
    backgroundColor: 'rgba(38, 44, 38, 0.86)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.24)',
    borderRadius: RADIUS.xl,
    padding: 24,
    gap: 14,
    ...(Platform.OS === 'web'
      ? ({
          backdropFilter: 'blur(24px) saturate(1.3)',
          WebkitBackdropFilter: 'blur(24px) saturate(1.3)',
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.28), 0 24px 60px -20px rgba(0,0,0,0.65)',
        } as any)
      : {}),
  },
  title: { fontSize: 22, fontWeight: '900', color: COLORS.textPrimary, letterSpacing: 0.4 },
  sectorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderLeftWidth: 3,
    borderLeftColor: COLORS.lime,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  starsText: { ...TYPE.mono, color: COLORS.lime, fontSize: 14 },
  shardsText: { ...TYPE.mono, color: COLORS.mint, fontWeight: '900', fontSize: 12 },
  statsRow: { flexDirection: 'row', gap: 8, width: '100%' },
  statBox: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: RADIUS.md,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 2,
  },
  statVal: { ...TYPE.mono, fontSize: 17, fontWeight: '900', color: COLORS.textPrimary },
  btnRow: { flexDirection: 'row', gap: 10, width: '100%', marginTop: 4 },
  btn: { flex: 1, paddingVertical: 14, borderRadius: RADIUS.pill, alignItems: 'center' },
  btnPrimary: { backgroundColor: COLORS.mint },
  btnSecondary: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: COLORS.borderHighlight,
  },
  btnTextDark: { ...TYPE.mono, color: COLORS.darkInk, fontWeight: '900', fontSize: 12 },
  btnTextLight: { ...TYPE.mono, color: COLORS.textPrimary, fontWeight: '800', fontSize: 12 },
  savingText: { ...TYPE.mono, color: COLORS.textMuted, fontSize: 10, textAlign: 'center' },
});

export default ResultModal;
