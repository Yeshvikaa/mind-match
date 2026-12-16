import React from 'react';
import { View, Image, StyleSheet, Platform } from 'react-native';
import { COLORS } from '../theme';
import { useSpatial } from '../context/SpatialContext';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const MINDMATCH_BG = require('../assets/mindmatch-bg.jpg');

const MonolithCanvas: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const { brightness, lightsOn } = useSpatial();

  const effectiveBrightness = lightsOn ? brightness : 0;
  const dimOpacity = lightsOn ? ((100 - effectiveBrightness) / 100) * 0.28 : 0.34;
  const sunOpacity = lightsOn ? 0.25 + (effectiveBrightness / 100) * 0.75 : 0.12;

  return (
    <View style={styles.root}>
      {/* Lightweight full-bleed sunlit Scandinavian room still + sun glow + vignette (zero video/rAF lag) */}
      {Platform.OS === 'web' ? (
        <div
          id="room"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 0,
            overflow: 'hidden',
            pointerEvents: 'none',
          }}>
          <img
            src={typeof MINDMATCH_BG === 'string' ? MINDMATCH_BG : MINDMATCH_BG?.default || MINDMATCH_BG?.uri}
            alt=""
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transform: 'scale(1.02)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background:
                'radial-gradient(40% 50% at 18% 30%, rgba(255, 236, 190, 0.35), transparent 70%)',
              mixBlendMode: 'soft-light',
              opacity: sunOpacity,
              transition: 'opacity 0.6s ease',
            }}
          />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background:
                'radial-gradient(circle at 50% 45%, transparent 45%, rgba(16, 18, 14, 0.42) 100%)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              backgroundColor: '#1b1a14',
              opacity: dimOpacity,
              transition: 'opacity 0.6s ease',
            }}
          />
        </div>
      ) : (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Image source={MINDMATCH_BG} style={styles.nativeRoom} resizeMode="cover" />
          <View style={[styles.nativeDim, { opacity: dimOpacity + 0.15 }]} />
        </View>
      )}

      <View style={styles.content}>{children}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  nativeRoom: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  nativeDim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#1b1a14',
  },
  content: {
    flex: 1,
    zIndex: 1,
  },
});

export default MonolithCanvas;
