import React, { useEffect, useRef } from 'react';
import { Animated, Text, View, StyleSheet, Platform } from 'react-native';
import { useSpatial } from '../context/SpatialContext';
import { COLORS, RADIUS } from '../theme';

const ToastOverlay: React.FC = () => {
  const { toastMessage } = useSpatial();
  const activeToast = toastMessage;

  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(anim, {
      toValue: activeToast ? 1 : 0,
      duration: 320,
      useNativeDriver: true,
    }).start();
  }, [activeToast, anim]);

  if (!activeToast) return null;

  const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [24, 0] });

  const webGlass: any =
    Platform.OS === 'web'
      ? {
          backdropFilter: 'blur(24px) saturate(1.35)',
          WebkitBackdropFilter: 'blur(24px) saturate(1.35)',
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.28), 0 18px 40px -14px rgba(0,0,0,0.5)',
        }
      : null;

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.wrap,
        webGlass,
        { opacity: anim, transform: [{ translateY }] },
      ]}>
      <View style={styles.checkCircle}>
        <Text style={styles.checkMark}>✓</Text>
      </View>
      <Text style={styles.text}>{activeToast}</Text>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    bottom: 24,
    alignSelf: 'center',
    zIndex: 999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(86, 90, 82, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.24)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADIUS.pill,
  },
  checkCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: COLORS.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkMark: {
    color: COLORS.darkInk,
    fontSize: 12,
    fontWeight: '800',
  },
  text: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
});

export default ToastOverlay;
