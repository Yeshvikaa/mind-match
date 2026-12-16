import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform, useWindowDimensions } from 'react-native';
import { useSpatial, SpatialRailId } from '../context/SpatialContext';
import { COLORS, RADIUS } from '../theme';
import { soundEngine } from '../utils/soundEngine';
import NeuralGlyph from './NeuralGlyph';

interface SpatialIconRailProps {
  onNavigateTab: (tabName: string) => void;
}

const RAIL_ITEMS: { id: SpatialRailId; sym: string; label: string; tab: string }[] = [
  { id: 'home', sym: '🧠', label: 'Home', tab: 'NeuralCommand' },
  { id: 'climate', sym: '🌀', label: 'Worlds', tab: 'Expedition' },
  { id: 'security', sym: '⚡', label: 'Arena', tab: 'CyberArena' },
  { id: 'lighting', sym: '💎', label: 'Brain Lab', tab: 'NeuralLab' },
  { id: 'settings', sym: '🛡️', label: 'Profile', tab: 'Profile' },
];

const SpatialIconRail: React.FC<SpatialIconRailProps> = ({ onNavigateTab }) => {
  const { width } = useWindowDimensions();
  const { activeRail, setActiveRail, showToast } = useSpatial();
  const [hovered, setHovered] = useState<SpatialRailId | null>(null);

  // Hide on <= 900px or native mobile
  if (Platform.OS !== 'web' || width <= 900) return null;

  const webGlass: any = {
    backdropFilter: 'blur(28px) saturate(1.35)',
    WebkitBackdropFilter: 'blur(28px) saturate(1.35)',
    boxShadow:
      'inset 0 1px 0 rgba(255,255,255,0.28), 0 24px 60px -24px rgba(24, 24, 18, 0.5)',
  };

  return (
    <View style={[styles.rail, webGlass]}>
      {RAIL_ITEMS.map((item) => {
        const active = activeRail === item.id;
        const isHov = hovered === item.id;
        return (
          <View key={item.id} style={styles.btnWrap}>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => {
                soundEngine.playNav();
                setActiveRail(item.id);
                onNavigateTab(item.tab);
                showToast(`${item.label} active`);
              }}
              {...({
                onMouseEnter: () => setHovered(item.id),
                onMouseLeave: () => setHovered(null),
              } as any)}
              style={[
                styles.railBtn,
                active && styles.railBtnActive,
                isHov && !active && styles.railBtnHover,
                isHov && ({ transform: [{ scale: 1.08 }] } as any),
              ]}>
              <NeuralGlyph
                symbol={item.sym}
                size={18}
                color={active ? '#1b1d19' : '#FFFFFF'}
              />
            </TouchableOpacity>
            {isHov && (
              <View pointerEvents="none" style={[styles.tooltip, webGlass]}>
                <Text style={styles.tooltipTxt}>{item.label}</Text>
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  rail: {
    position: 'absolute',
    left: 22,
    top: '30%',
    width: 64,
    padding: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.glass,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    gap: 8,
    alignItems: 'center',
    zIndex: 40,
  },
  btnWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  railBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  railBtnActive: {
    backgroundColor: '#FFFFFF',
  },
  railBtnHover: {
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  tooltip: {
    position: 'absolute',
    left: 62,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.glass,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.24)',
    minWidth: 112,
  },
  tooltipTxt: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
});

export default SpatialIconRail;
