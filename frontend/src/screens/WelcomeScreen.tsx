import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import NeuralGlyph from '../components/NeuralGlyph';
import { COLORS, CONTENT_MAX_WIDTH, FONT_FAMILY, RADIUS, TYPE } from '../theme';
import { soundEngine } from '../utils/soundEngine';

const HIGHLIGHTS = [
  {
    sym: '💎',
    title: '35 Interactive Brain Games',
    desc: 'Memory, Logic, Spatial, Number, Attention, Strategy & Hybrid drills across 30 levels.',
  },
  {
    sym: '🌀',
    title: '4 Neural Sectors & Bosses',
    desc: 'Unlock Neon Cortex, Astral Drift, Quantum Sanctum, and 5-phase AI boss battles.',
  },
  {
    sym: '⚡',
    title: 'Real-Time 1v1 Cyber Arena',
    desc: 'Challenge players live with room codes, quick match, ranked tiers, and chat.',
  },
];

const WelcomeScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { width } = useWindowDimensions();
  const isWide = width >= 760;

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.scroll}>
      <View style={styles.window}>
        {/* Top Brand Pill */}
        <View style={styles.topRow}>
          <View style={styles.brand}>
            <View style={styles.brandOrb}>
              <NeuralGlyph symbol="🧠" size={18} color={COLORS.darkInk} />
            </View>
            <View>
              <Text style={styles.brandTitle}>Mind Match</Text>
              <Text style={styles.brandSub}>Spatial Cognitive Studio</Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.signInChip}
            onPress={() => {
              soundEngine.playNav();
              navigation.navigate('Auth', { initialMode: 'login' });
            }}>
            <Text style={styles.signInChipText}>Sign In</Text>
          </TouchableOpacity>
        </View>

        {/* Hero Section */}
        <View style={styles.heroBox}>
          <View style={styles.badge}>
            <View style={styles.badgeDot} />
            <Text style={styles.badgeText}>NEURAL ODYSSEY · COGNITIVE TRAINING</Text>
          </View>

          <Text style={[styles.heroTitle, isWide && styles.heroTitleWide]}>
            Your Mind Is The Ultimate Weapon.
          </Text>
          <Text style={styles.heroSub}>
            Master memory, logic, spatial rotation, rapid calculation, and focus through 35 interactive brain games, story expeditions, and live 1v1 cyber duels.
          </Text>

          <View style={[styles.ctaRow, isWide && styles.ctaRowWide]}>
            <TouchableOpacity
              activeOpacity={0.88}
              style={styles.getStartedBtn}
              onPress={() => {
                soundEngine.playButton();
                navigation.navigate('Auth', { initialMode: 'register' });
              }}>
              <Text style={styles.getStartedText}>Get Started →</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.loginBtn}
              onPress={() => {
                soundEngine.playNav();
                navigation.navigate('Auth', { initialMode: 'login' });
              }}>
              <Text style={styles.loginBtnText}>I Already Have an Account</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 3 Feature Cards */}
        <View style={[styles.grid, isWide && styles.gridWide]}>
          {HIGHLIGHTS.map((item) => (
            <View key={item.title} style={styles.card}>
              <View style={styles.cardIcon}>
                <NeuralGlyph symbol={item.sym} size={20} color={COLORS.mint} />
              </View>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.cardDesc}>{item.desc}</Text>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
    paddingVertical: 32,
  },
  window: {
    width: '100%',
    maxWidth: CONTENT_MAX_WIDTH,
    alignSelf: 'center',
    backgroundColor: COLORS.glass,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    borderRadius: RADIUS.xl,
    padding: 26,
    gap: 24,
    ...(Platform.OS === 'web'
      ? ({
          backdropFilter: 'blur(22px) saturate(1.25)',
          WebkitBackdropFilter: 'blur(22px) saturate(1.25)',
          boxShadow:
            'inset 0 1px 0 rgba(255,255,255,0.28), 0 28px 70px -24px rgba(24, 24, 18, 0.5)',
        } as any)
      : {}),
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  brandOrb: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
    ...(FONT_FAMILY ? { fontFamily: FONT_FAMILY } : {}),
  },
  brandSub: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  signInChip: {
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.24)',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 18,
    paddingVertical: 9,
  },
  signInChipText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  heroBox: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    borderRadius: RADIUS.lg,
    padding: 26,
    gap: 14,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(142, 240, 214, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(142, 240, 214, 0.35)',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  badgeDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.mint,
  },
  badgeText: {
    ...TYPE.micro,
    fontSize: 10,
    color: COLORS.mint,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '800',
    lineHeight: 36,
    letterSpacing: -0.8,
    ...(FONT_FAMILY ? { fontFamily: FONT_FAMILY } : {}),
  },
  heroTitleWide: {
    fontSize: 40,
    lineHeight: 46,
  },
  heroSub: {
    color: COLORS.textSecondary,
    fontSize: 15,
    lineHeight: 23,
    maxWidth: 680,
  },
  ctaRow: {
    gap: 10,
    marginTop: 6,
  },
  ctaRowWide: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  getStartedBtn: {
    backgroundColor: COLORS.mint,
    borderRadius: RADIUS.pill,
    paddingVertical: 15,
    paddingHorizontal: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  getStartedText: {
    color: COLORS.darkInk,
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  loginBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    borderRadius: RADIUS.pill,
    paddingVertical: 15,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  grid: {
    gap: 14,
  },
  gridWide: {
    flexDirection: 'row',
  },
  card: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.075)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    borderRadius: RADIUS.lg,
    padding: 18,
    gap: 8,
  },
  cardIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(142, 240, 214, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  cardDesc: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
});

export default WelcomeScreen;
