import React, { Component } from 'react';
import { StatusBar, View, ActivityIndicator, StyleSheet, Text, Platform, useWindowDimensions } from 'react-native';
import { NavigationContainer, DefaultTheme, useIsFocused } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator, BottomTabBar, BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider, SafeAreaView, initialWindowMetrics } from 'react-native-safe-area-context';

import { AuthProvider, useAuth } from './src/context/AuthContext';
import { OdysseyProvider } from './src/context/OdysseyContext';
import { SocketProvider } from './src/context/SocketContext';
import { SpatialProvider } from './src/context/SpatialContext';
import MonolithCanvas from './src/components/MonolithCanvas';
import ToastOverlay from './src/components/ToastOverlay';
import WebTopNavbar from './src/components/WebTopNavbar';
import SpatialIconRail from './src/components/SpatialIconRail';

import AuthScreen from './src/screens/AuthScreen';
import WelcomeScreen from './src/screens/WelcomeScreen';
import CommandCenterScreen from './src/screens/CommandCenterScreen';
import GameScreen from './src/screens/GameScreen';
import MultiplayerScreen from './src/screens/MultiplayerScreen';
import MultiplayerArenaScreen from './src/screens/MultiplayerArenaScreen';
import NeuralLabScreen from './src/screens/NeuralLabScreen';
import ProfileSocialScreen from './src/screens/ProfileSocialScreen';
import BossArenaScreen from './src/screens/BossArenaScreen';
import MiniGamesScreen from './src/screens/MiniGamesScreen';
import AdminScreen from './src/screens/AdminScreen';
import NeuralGlyph from './src/components/NeuralGlyph';
import { COLORS, RADIUS, TYPE } from './src/theme';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const NavTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: 'transparent',
    card: COLORS.bg,
    text: COLORS.textPrimary,
    border: COLORS.border,
    primary: COLORS.primary,
  },
};

const TabGlyph = ({ sym, focused }: { sym: string; focused: boolean }) => (
  <View style={[styles.tabPillIcon, focused && styles.tabPillIconActive]}>
    <NeuralGlyph symbol={sym} size={15} color={focused ? COLORS.darkInk : COLORS.textSecondary} />
  </View>
);

const CommandIcon = ({ focused }: { focused: boolean }) => <TabGlyph sym="🧠" focused={focused} />;
const ExpeditionIcon = ({ focused }: { focused: boolean }) => <TabGlyph sym="🌀" focused={focused} />;
const ArenaIcon = ({ focused }: { focused: boolean }) => <TabGlyph sym="⚡" focused={focused} />;
const LabIcon = ({ focused }: { focused: boolean }) => <TabGlyph sym="💎" focused={focused} />;
const ProfileIcon = ({ focused }: { focused: boolean }) => <TabGlyph sym="🛡️" focused={focused} />;

const withFocusScene = <P extends object>(Wrapped: React.ComponentType<P>): React.FC<P> => {
  const FocusedScene: React.FC<P> = (props) => {
    const isFocused = useIsFocused();
    if (!isFocused) {
      return <View style={styles.hiddenScene} />;
    }
    return (
      <View style={styles.activeScene}>
        <Wrapped {...props} />
      </View>
    );
  };
  return FocusedScene;
};

const FocusedCommandCenter = withFocusScene(CommandCenterScreen);
const FocusedGameScreen = withFocusScene(GameScreen);
const FocusedMultiplayerScreen = withFocusScene(MultiplayerScreen);
const FocusedNeuralLabScreen = withFocusScene(NeuralLabScreen);
const FocusedProfileSocialScreen = withFocusScene(ProfileSocialScreen);

const MainTabs = ({ navigation }: any) => {
  const { width } = useWindowDimensions();
  const isDesktopWeb = Platform.OS === 'web' && width > 900;

  const renderTabBar = (props: BottomTabBarProps) =>
    isDesktopWeb ? <WebTopNavbar {...props} /> : <BottomTabBar {...props} />;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {isDesktopWeb && (
        <SpatialIconRail onNavigateTab={(tabName) => navigation.navigate(tabName)} />
      )}
      <Tab.Navigator
        tabBar={renderTabBar}
        screenOptions={{
          headerShown: false,
          tabBarPosition: isDesktopWeb ? 'top' : 'bottom',
          sceneStyle: { backgroundColor: 'transparent' },
          tabBarStyle: {
            backgroundColor: 'rgba(62, 66, 58, 0.72)',
            borderTopWidth: 1,
            borderWidth: 1,
            borderColor: 'rgba(255, 255, 255, 0.22)',
            borderRadius: RADIUS.xl,
            marginHorizontal: 14,
            marginBottom: 10,
            height: 62,
            paddingBottom: 6,
            paddingTop: 6,
          },
          tabBarActiveTintColor: COLORS.mint,
          tabBarInactiveTintColor: COLORS.textMuted,
          tabBarLabelStyle: {
            fontSize: 9,
            fontWeight: '700',
            letterSpacing: 0.7,
            textTransform: 'uppercase',
          },
        }}>
        <Tab.Screen
          name="NeuralCommand"
          component={FocusedCommandCenter}
          options={{ title: 'Command', tabBarLabel: 'COMMAND', tabBarIcon: CommandIcon }}
        />
        <Tab.Screen
          name="Expedition"
          component={FocusedGameScreen}
          options={{ title: 'Expedition', tabBarLabel: 'SECTORS', tabBarIcon: ExpeditionIcon }}
        />
        <Tab.Screen
          name="CyberArena"
          component={FocusedMultiplayerScreen}
          options={{ title: 'Arena', tabBarLabel: 'ARENA', tabBarIcon: ArenaIcon }}
        />
        <Tab.Screen
          name="NeuralLab"
          component={FocusedNeuralLabScreen}
          options={{ title: 'Lab', tabBarLabel: 'LAB', tabBarIcon: LabIcon }}
        />
        <Tab.Screen
          name="Profile"
          component={FocusedProfileSocialScreen}
          options={{ title: 'Profile', tabBarLabel: 'PROFILE', tabBarIcon: ProfileIcon }}
        />
      </Tab.Navigator>
    </SafeAreaView>
  );
};

const RootNavigator = () => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <View style={styles.loading}>
        <View style={styles.loadingCard}>
          <ActivityIndicator size="large" color={COLORS.mint} />
          <Text style={styles.loadingTitle}>Mind Match</Text>
          <Text style={styles.loadingSub}>Initializing Cognitive Studio…</Text>
        </View>
      </View>
    );
  }

  return (
    <NavigationContainer theme={NavTheme}>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: 'transparent' },
        }}>
        {!isAuthenticated ? (
          <>
            <Stack.Screen name="Welcome" component={WelcomeScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Auth" component={AuthScreen} options={{ headerShown: false }} />
          </>
        ) : (
          <>
            <Stack.Screen name="Main" component={MainTabs} options={{ headerShown: false }} />
            <Stack.Screen
              name="MultiplayerArena"
              component={MultiplayerArenaScreen}
              options={{ title: 'CYBER DUEL // LIVE' }}
            />
            <Stack.Screen
              name="BossArena"
              component={BossArenaScreen}
              options={{ title: 'GUARDIAN ENCOUNTER' }}
            />
            <Stack.Screen
              name="MiniGames"
              component={MiniGamesScreen}
              options={{ title: 'COGNITIVE DRILLS' }}
            />
            <Stack.Screen
              name="AdminPanel"
              component={AdminScreen}
              options={{ title: 'SYSTEM COMMAND // ADMIN' }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

class ErrorBoundary extends Component<
  { children: React.ReactNode },
  { error: Error | null }
> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <View style={styles.loading}>
          <Text style={styles.errorTitle}>SYSTEM FAULT</Text>
          <Text style={styles.errorBody}>{this.state.error.message}</Text>
        </View>
      );
    }
    return this.props.children;
  }
}

const WEB_FALLBACK_METRICS = {
  frame: { x: 0, y: 0, width: 0, height: 0 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

export default function App() {
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics ?? WEB_FALLBACK_METRICS}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />
      <SpatialProvider>
        <MonolithCanvas>
          <ErrorBoundary>
            <AuthProvider>
              <OdysseyProvider>
                <SocketProvider>
                  <RootNavigator />
                  <ToastOverlay />
                </SocketProvider>
              </OdysseyProvider>
            </AuthProvider>
          </ErrorBoundary>
        </MonolithCanvas>
      </SpatialProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  activeScene: { flex: 1 },
  hiddenScene: { display: 'none' },
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loadingCard: {
    backgroundColor: COLORS.glass,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    borderRadius: RADIUS.xl,
    paddingHorizontal: 32,
    paddingVertical: 28,
    alignItems: 'center',
    gap: 10,
  },
  loadingTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
  },
  loadingSub: {
    color: COLORS.textSecondary,
    fontSize: 13,
  },
  tabPillIcon: {
    width: 28,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabPillIconActive: {
    backgroundColor: COLORS.mint,
  },
  tabCode: {
    ...TYPE.mono,
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textMuted,
  },
  tabCodeActive: {
    color: COLORS.primary,
  },
  errorTitle: {
    color: COLORS.danger,
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 2,
    marginBottom: 8,
  },
  errorBody: {
    color: COLORS.textPrimary,
    fontSize: 14,
    textAlign: 'center',
  },
});
