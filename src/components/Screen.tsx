import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DomainMoodProvider, useTheme } from '@/theme/ThemeContext';
import { DARK_ATMOSPHERE, DomainMood, LIGHT_ATMOSPHERE, spacing } from '@/theme/tokens';

interface ScreenProps {
  children: React.ReactNode;
  scroll?: boolean;
  edges?: ('top' | 'bottom' | 'left' | 'right')[];
  contentStyle?: ViewStyle;
  onRefresh?: () => void;
  refreshing?: boolean;
  keyboardAvoiding?: boolean;
  mood?: DomainMood;
  floatingAction?: React.ReactNode;
}

export function Screen({
  children,
  scroll = true,
  edges = ['top'],
  contentStyle,
  onRefresh,
  refreshing = false,
  keyboardAvoiding = false,
  mood = 'default',
  floatingAction,
}: ScreenProps) {
  const { colors, isDark } = useTheme();
  const atmosphere = isDark ? DARK_ATMOSPHERE[mood] : LIGHT_ATMOSPHERE[mood];

  const inner = scroll ? (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={[styles.scrollContent, contentStyle]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={atmosphere.accent}
            colors={[atmosphere.accent]}
          />
        ) : undefined
      }
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.flex, styles.padded, contentStyle]}>{children}</View>
  );

  return (
    <LinearGradient
      colors={atmosphere.gradientColors}
      start={{ x: 0.1, y: 0 }}
      end={{ x: 0.9, y: 1 }}
      style={[styles.safe, { backgroundColor: colors.background }]}
    >
      <DomainMoodProvider mood={mood}>
        <SafeAreaView edges={edges} style={styles.flex}>
          {keyboardAvoiding ? (
            <KeyboardAvoidingView
              style={styles.flex}
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
              {inner}
            </KeyboardAvoidingView>
          ) : (
            inner
          )}
        </SafeAreaView>
        {floatingAction ? <View pointerEvents="box-none" style={styles.floatingAction}>{floatingAction}</View> : null}
      </DomainMoodProvider>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  floatingAction: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.lg + 70,
    zIndex: 20,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxxl + 86,
    gap: spacing.lg,
  },
  padded: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
});
