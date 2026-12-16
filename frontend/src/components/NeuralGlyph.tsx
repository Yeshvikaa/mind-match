import React from 'react';
import { View, StyleSheet } from 'react-native';
import { COLORS } from '../theme';

interface NeuralGlyphProps {
  symbol: string;
  size?: number;
  color?: string;
}

/**
 * Custom architectural geometric glyphs for Mind Match tiles & emblems.
 * Maps any emoji/string symbol deterministically to a crisp pure-View geometric mark.
 */
const GLYPH_MAP: Record<string, number> = {
  '🧠': 0,
  '⚡': 1,
  '👁️': 2,
  '👑': 3,
  '🔮': 4,
  '🌀': 5,
  '🧪': 6,
  '💎': 7,
  '🔑': 8,
  '❤️': 9,
  '🌟': 10,
  '🍀': 11,
  '🛸': 12,
  '🧬': 13,
  '🛰️': 14,
  '💠': 15,
};

const NeuralGlyph: React.FC<NeuralGlyphProps> = ({
  symbol,
  size = 28,
  color = COLORS.textPrimary,
}) => {
  const index =
    GLYPH_MAP[symbol] ??
    Math.abs(symbol.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0)) % 16;

  const half = size / 2;
  const stroke = Math.max(2, Math.round(size * 0.08));

  switch (index % 8) {
    case 0:
      // Concentric Ring + Core
      return (
        <View style={[styles.wrap, { width: size, height: size }]}>
          <View style={{ width: size, height: size, borderRadius: half, borderWidth: stroke, borderColor: color, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: size * 0.36, height: size * 0.36, borderRadius: size * 0.18, backgroundColor: color }} />
          </View>
        </View>
      );
    case 1:
      // Split Diamond
      return (
        <View style={[styles.wrap, { width: size, height: size }]}>
          <View style={{ width: size * 0.68, height: size * 0.68, borderWidth: stroke, borderColor: color, transform: [{ rotate: '45deg' }], alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: '100%', height: stroke, backgroundColor: color }} />
          </View>
        </View>
      );
    case 2:
      // Crosshair Reticle
      return (
        <View style={[styles.wrap, { width: size, height: size }]}>
          <View style={{ width: size * 0.85, height: size * 0.85, borderRadius: size * 0.425, borderWidth: stroke, borderColor: color, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ position: 'absolute', width: size, height: stroke, backgroundColor: color }} />
            <View style={{ position: 'absolute', width: stroke, height: size, backgroundColor: color }} />
          </View>
        </View>
      );
    case 3:
      // Twin Monolith Bars
      return (
        <View style={[styles.wrap, { width: size, height: size, flexDirection: 'row', gap: size * 0.16 }]}>
          <View style={{ width: size * 0.24, height: size * 0.86, backgroundColor: color }} />
          <View style={{ width: size * 0.24, height: size * 0.56, backgroundColor: color, alignSelf: 'flex-end' }} />
        </View>
      );
    case 4:
      // Nested Square Frame
      return (
        <View style={[styles.wrap, { width: size, height: size }]}>
          <View style={{ width: size * 0.86, height: size * 0.86, borderWidth: stroke, borderColor: color, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: size * 0.4, height: size * 0.4, backgroundColor: color }} />
          </View>
        </View>
      );
    case 5:
      // Orbital Triad
      return (
        <View style={[styles.wrap, { width: size, height: size }]}>
          <View style={{ width: size * 0.34, height: size * 0.34, borderRadius: size * 0.17, backgroundColor: color, position: 'absolute', top: 0 }} />
          <View style={{ width: size * 0.34, height: size * 0.34, borderRadius: size * 0.17, borderWidth: stroke, borderColor: color, position: 'absolute', bottom: 2, left: 2 }} />
          <View style={{ width: size * 0.34, height: size * 0.34, borderRadius: size * 0.17, borderWidth: stroke, borderColor: color, position: 'absolute', bottom: 2, right: 2 }} />
        </View>
      );
    case 6:
      // Diagonal Slash Node
      return (
        <View style={[styles.wrap, { width: size, height: size }]}>
          <View style={{ width: size * 0.85, height: size * 0.85, borderWidth: stroke, borderColor: color, borderRadius: 4, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: size * 0.9, height: stroke, backgroundColor: color, transform: [{ rotate: '-45deg' }] }} />
          </View>
        </View>
      );
    default:
      // Quadrant Grid
      return (
        <View style={[styles.wrap, { width: size, height: size, flexDirection: 'row', flexWrap: 'wrap', gap: size * 0.12 }]}>
          <View style={{ width: size * 0.38, height: size * 0.38, backgroundColor: color }} />
          <View style={{ width: size * 0.38, height: size * 0.38, borderWidth: stroke, borderColor: color }} />
          <View style={{ width: size * 0.38, height: size * 0.38, borderWidth: stroke, borderColor: color }} />
          <View style={{ width: size * 0.38, height: size * 0.38, backgroundColor: color }} />
        </View>
      );
  }
};

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default NeuralGlyph;
