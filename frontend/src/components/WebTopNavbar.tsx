import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform, Animated } from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useAuth } from '../context/AuthContext';
import { useSpatial } from '../context/SpatialContext';
import { COLORS, RADIUS, FONT_FAMILY } from '../theme';
import { soundEngine } from '../utils/soundEngine';
import NeuralGlyph from './NeuralGlyph';

const TAB_META: Record<string, { sym: string; label: string }> = {
  NeuralCommand: { sym: '🧠', label: 'Home' },
  Expedition: { sym: '🌀', label: 'Worlds' },
  CyberArena: { sym: '⚡', label: 'Arena' },
  NeuralLab: { sym: '💎', label: 'Brain Lab' },
  Profile: { sym: '🛡️', label: 'Profile' },
};

const ROUTE_TO_RAIL: Record<string, 'home' | 'climate' | 'security' | 'lighting' | 'settings'> = {
  NeuralCommand: 'home',
  Expedition: 'climate',
  CyberArena: 'security',
  NeuralLab: 'lighting',
  Profile: 'settings',
};

const WebTopNavbar: React.FC<BottomTabBarProps> = ({ state, navigation }) => {
  const { user, logout } = useAuth();
  const { showToast, setActiveRail } = useSpatial();
  const [pillRect, setPillRect] = useState<{ left: number; width: number }>({ left: 4, width: 108 });
  const itemLayouts = useRef<Record<number, { x: number; width: number }>>({});
  const plusRotate = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const layout = itemLayouts.current[state.index];
    if (layout) {
      setPillRect({ left: layout.x, width: layout.width });
    }
    const routeName = state.routes[state.index]?.name;
    const railId = routeName ? ROUTE_TO_RAIL[routeName] : undefined;
    if (railId) {
      setActiveRail(railId);
    }
  }, [state.index, state.routes, setActiveRail]);

  const spinPlus = (toValue: number) => {
    Animated.spring(plusRotate, {
      toValue,
      friction: 6,
      tension: 120,
      useNativeDriver: true,
    }).start();
  };

  const plusDeg = plusRotate.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '90deg'] });

  const webGlass: any =
    Platform.OS === 'web'
      ? {
          backdropFilter: 'blur(28px) saturate(1.35)',
          WebkitBackdropFilter: 'blur(28px) saturate(1.35)',
          boxShadow:
            'inset 0 1px 0 rgba(255,255,255,0.28), 0 24px 60px -24px rgba(24, 24, 18, 0.5)',
        }
      : null;

  const webIndicatorStyle: any =
    Platform.OS === 'web'
      ? {
          transition:
            'left 0.7s cubic-bezier(0.34, 1.56, 0.64, 1), width 0.7s cubic-bezier(0.34, 1.56, 0.64, 1)',
        }
      : null;

  return (
    <View style={styles.outer}>
      <View style={styles.row}>
        {/* Brand chip */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => {
            soundEngine.playNav();
            navigation.navigate('NeuralCommand');
          }}
          style={[styles.sideGlass, webGlass]}>
          <View style={styles.brandOrb}>
            <NeuralGlyph symbol="🧠" size={14} color={COLORS.darkInk} />
          </View>
          <Text style={styles.brandText}>Mind Match</Text>
        </TouchableOpacity>

        {/* HAVEN Top-Center Floating Glass Pill Tab Bar */}
        <View style={[styles.tabPill, webGlass]}>
          <View style={styles.links}>
            {/* Sliding Spring White Indicator */}
            <View
              pointerEvents="none"
              style={[
                styles.activeIndicator,
                { left: pillRect.left, width: pillRect.width },
                webIndicatorStyle,
              ]}
            />
            {state.routes.map((route, index) => {
              const focused = state.index === index;
              const meta = TAB_META[route.name] || { sym: '💠', label: route.name };
              return (
                <TouchableOpacity
                  key={route.key}
                  activeOpacity={0.88}
                  onLayout={(e) => {
                    const { x, width } = e.nativeEvent.layout;
                    itemLayouts.current[index] = { x, width };
                    if (state.index === index) {
                      setPillRect({ left: x, width });
                    }
                  }}
                  onPress={() => {
                    soundEngine.playNav();
                    navigation.navigate(route.name);
                  }}
                  style={styles.linkPill}>
                  <NeuralGlyph
                    symbol={meta.sym}
                    size={14}
                    color={focused ? '#1b1d19' : '#FFFFFF'}
                  />
                  <Text style={[styles.linkText, focused && styles.linkTextActive]}>
                    {meta.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Round "+" quick-play button that rotates 90 deg on hover */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => {
              soundEngine.playButton();
              navigation.navigate('MiniGames');
            }}
            {...(Platform.OS === 'web'
              ? {
                  onMouseEnter: () => spinPlus(1),
                  onMouseLeave: () => spinPlus(0),
                }
              : {})}
            style={styles.plusBtn}>
            <Animated.Text style={[styles.plusTxt, { transform: [{ rotate: plusDeg }] }]}>
              +
            </Animated.Text>
          </TouchableOpacity>
        </View>

        {/* User & Sign Out pill */}
        <View style={[styles.sideGlass, webGlass]}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => {
              showToast(`${user?.username || 'Explorer'} · ${user?.stats?.points || 0} pts`);
              navigation.navigate('Profile');
            }}
            style={styles.userPill}>
            <Text style={styles.userName}>{user?.username}</Text>
            <Text style={styles.userPts}>{user?.stats?.points || 0} pts</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
            <Text style={styles.logoutText}>Sign Out</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  outer: {
    width: '100%',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 10,
    zIndex: 30,
  },
  row: {
    width: '100%',
    maxWidth: 1220,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  sideGlass: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.glass,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
    height: 52,
  },
  brandOrb: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: -0.2,
    ...(FONT_FAMILY ? { fontFamily: FONT_FAMILY } : {}),
  },
  tabPill: {
    height: 60,
    padding: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.glass,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  links: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
    height: 48,
  },
  activeIndicator: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    backgroundColor: '#FFFFFF',
    borderRadius: RADIUS.pill,
  },
  linkPill: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 16,
    borderRadius: RADIUS.pill,
    zIndex: 1,
  },
  linkText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
    ...(FONT_FAMILY ? { fontFamily: FONT_FAMILY } : {}),
  },
  linkTextActive: {
    color: '#1b1d19',
    fontWeight: '700',
  },
  plusBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusTxt: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '500',
    lineHeight: 24,
  },
  userPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 6,
  },
  userName: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    ...(FONT_FAMILY ? { fontFamily: FONT_FAMILY } : {}),
  },
  userPts: {
    color: COLORS.mint,
    fontSize: 12,
    fontWeight: '700',
  },
  logoutBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  logoutText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
});

export default WebTopNavbar;
