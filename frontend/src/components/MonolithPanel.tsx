import React from 'react';
import { View, StyleSheet, StyleProp, ViewStyle, Platform } from 'react-native';
import { COLORS, RADIUS } from '../theme';

interface MonolithPanelProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  accentColor?: string;
  mintActive?: boolean;
}

const MonolithPanel: React.FC<MonolithPanelProps> = ({
  children,
  style,
  accentColor,
  mintActive,
}) => {
  // No nested backdrop-filter inside the frosted-glass window — keeps scrolling & interactions 60fps
  const webSurfaceStyle: any =
    Platform.OS === 'web'
      ? mintActive
        ? {
            backgroundImage: 'linear-gradient(135deg, #e3fbb0 0%, #8ef0d6 45%, #3cc4b4 100%)',
            boxShadow:
              'inset 0 1px 0 rgba(255,255,255,0.65), 0 18px 40px -20px rgba(60, 196, 180, 0.45)',
          }
        : {
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.16)',
          }
      : null;

  return (
    <View
      style={[
        styles.panel,
        mintActive && styles.mintPanel,
        accentColor ? { borderTopColor: accentColor, borderTopWidth: 2.5 } : null,
        webSurfaceStyle,
        style,
      ]}>
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  panel: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: 18,
    overflow: 'hidden',
  },
  mintPanel: {
    backgroundColor: COLORS.mint,
    borderColor: 'rgba(255, 255, 255, 0.45)',
  },
});

export default MonolithPanel;
