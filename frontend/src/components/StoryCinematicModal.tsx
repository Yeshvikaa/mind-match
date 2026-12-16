import React from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { COLORS, RADIUS, TYPE } from '../theme';
import NeuralGlyph from './NeuralGlyph';

interface StoryCinematicModalProps {
  visible: boolean;
  chapter: {
    id: number;
    title: string;
    speaker: string;
    dialogue: string;
  } | null;
  onContinue: () => void;
  onSkip: () => void;
}

const StoryCinematicModal: React.FC<StoryCinematicModalProps> = ({
  visible,
  chapter,
  onContinue,
  onSkip,
}) => {
  if (!chapter) {
    return null;
  }

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <View style={styles.box}>
          <View style={styles.topRow}>
            <Text style={styles.tag}>TRANSMISSION // CH.0{chapter.id}</Text>
            <TouchableOpacity onPress={onSkip} style={styles.skipBtn}>
              <Text style={styles.skipText}>SKIP ⏭</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.emblem}>
            <NeuralGlyph symbol="🧠" size={38} color={COLORS.primary} />
          </View>

          <Text style={styles.title}>{chapter.title.toUpperCase()}</Text>
          <Text style={styles.speaker}>{chapter.speaker}</Text>

          <View style={styles.dialogueBox}>
            <Text style={styles.dialogue}>"{chapter.dialogue}"</Text>
          </View>

          <TouchableOpacity style={styles.ctaBtn} onPress={onContinue}>
            <Text style={styles.ctaText}>ACKNOWLEDGE & DEPLOY →</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  box: {
    width: '100%',
    maxWidth: 480,
    backgroundColor: 'rgba(38, 44, 38, 0.86)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.24)',
    borderRadius: RADIUS.xl,
    padding: 24,
    gap: 16,
    ...(Platform.OS === 'web'
      ? ({
          backdropFilter: 'blur(24px) saturate(1.3)',
          WebkitBackdropFilter: 'blur(24px) saturate(1.3)',
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.28), 0 24px 60px -20px rgba(0,0,0,0.65)',
        } as any)
      : {}),
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tag: { ...TYPE.mono, color: COLORS.mint, fontSize: 10, fontWeight: '900', letterSpacing: 1.5 },
  skipBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  skipText: { ...TYPE.mono, color: COLORS.textPrimary, fontSize: 10, fontWeight: '700' },
  emblem: {
    width: 64,
    height: 64,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.mint,
    backgroundColor: 'rgba(142, 240, 214, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { color: COLORS.textPrimary, fontSize: 20, fontWeight: '900', letterSpacing: 0.4 },
  speaker: { ...TYPE.mono, color: COLORS.mint, fontSize: 11, fontWeight: '800' },
  dialogueBox: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    borderLeftWidth: 3,
    borderLeftColor: COLORS.mint,
    borderRadius: RADIUS.md,
    padding: 16,
  },
  dialogue: { color: COLORS.textPrimary, fontSize: 14, lineHeight: 22 },
  ctaBtn: {
    backgroundColor: COLORS.mint,
    borderRadius: RADIUS.pill,
    paddingVertical: 15,
    alignItems: 'center',
  },
  ctaText: { ...TYPE.mono, color: COLORS.darkInk, fontWeight: '900', fontSize: 12, letterSpacing: 1.4 },
});

export default StoryCinematicModal;
