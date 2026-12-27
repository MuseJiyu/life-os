import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Image, StyleSheet, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import * as LocalAuthentication from 'expo-local-authentication';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { getDatabase } from '@/database/client';
import { ThemeProvider, useTheme } from '@/theme/ThemeContext';
import { DARK_PALETTE } from '@/theme/tokens';
import { useSettingsStore } from '@/store/settingsStore';
import { useHabitsStore } from '@/store/habitsStore';
import { useFinanceStore } from '@/store/financeStore';
import { useIslamicStore } from '@/store/islamicStore';
import { useTasksStore } from '@/store/tasksStore';
import { useDecisionsStore } from '@/store/decisionsStore';
import { useJournalStore } from '@/store/journalStore';
import { Button } from '@/components/Button';

function RootNavigator() {
  const { colors, isDark } = useTheme();
  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
          animation: 'fade_from_bottom',
          animationDuration: 360,
          animationMatchesGesture: true,
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="decisions/index" />
        <Stack.Screen name="decisions/new" />
        <Stack.Screen name="decisions/[id]" />
        <Stack.Screen name="journal/index" />
        <Stack.Screen name="journal/[date]" />
        <Stack.Screen name="statistics/index" />
        <Stack.Screen name="settings/index" />
      </Stack>
    </>
  );
}

function AppLockGate() {
  const { colors } = useTheme();
  const enabled = useSettingsStore((s) => s.settings.appLockEnabled);
  const [unlocked, setUnlocked] = useState(false);
  const [checking, setChecking] = useState(false);
  const authenticating = useRef(false);

  const unlock = useCallback(async () => {
    if (authenticating.current) return;
    authenticating.current = true;
    setUnlocked(false);
    setChecking(true);
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Unlock LIFE OS',
        cancelLabel: 'Stay locked',
        disableDeviceFallback: false,
      });
      if (result.success) setUnlocked(true);
    } catch {
      setUnlocked(false);
    } finally {
      authenticating.current = false;
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const initialAuth = setTimeout(() => void unlock(), 0);
    let wasBackgrounded = false;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') {
        wasBackgrounded = true;
      } else if (wasBackgrounded) {
        wasBackgrounded = false;
        void unlock();
      }
    });
    return () => {
      clearTimeout(initialAuth);
      subscription.remove();
    };
  }, [enabled, unlock]);

  if (enabled && !unlocked) {
    return (
      <View style={[styles.lockScreen, { backgroundColor: colors.background }]}>
        <StatusBar style="light" />
        <Image source={require('../assets/images/life-os-emblem.png')} style={styles.lockLogo} resizeMode="contain" />
        <Text style={[styles.lockTitle, { color: colors.text }]}>LIFE OS is locked</Text>
        <Text style={[styles.lockSubtitle, { color: colors.textSecondary }]}>Use your device biometrics to continue.</Text>
        <Button label={checking ? 'Waiting for verification…' : 'Unlock with biometrics'} icon="lock-open-outline" onPress={() => void unlock()} loading={checking} />
      </View>
    );
  }
  return <RootNavigator />;
}

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const [bootError, setBootError] = useState<string | null>(null);

  const boot = async () => {
    setBootError(null);
    setReady(false);
    try {
      await getDatabase();
      await Promise.all([
        useSettingsStore.getState().hydrate(),
        useHabitsStore.getState().refresh(),
        useFinanceStore.getState().refresh(),
        useIslamicStore.getState().refresh(),
        useTasksStore.getState().refresh(),
        useDecisionsStore.getState().refresh(),
        useJournalStore.getState().refresh(),
      ]);
      setReady(true);
    } catch (err) {
      setBootError(err instanceof Error ? err.message : 'Unable to initialize local database.');
    }
  };

  useEffect(() => {
    const bootTask = setTimeout(() => void boot(), 0);
    return () => clearTimeout(bootTask);
  }, []);

  if (!ready) {
    return (
      <SafeAreaProvider>
        <View style={styles.splash}>
          <StatusBar style="light" />
          <Image
            source={require('../assets/images/life-os-emblem.png')}
            style={styles.splashLogo}
            resizeMode="contain"
          />
          <Text style={styles.brand}>LIFE OS</Text>
          <Text style={styles.tagline}>Personal Operating System</Text>
          {bootError ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{bootError}</Text>
              <Button label="Retry" onPress={() => void boot()} />
            </View>
          ) : (
            <ActivityIndicator size="small" color={DARK_PALETTE.accent} style={styles.spinner} />
          )}
        </View>
      </SafeAreaProvider>
    );
  }

  return (
    <GestureHandlerRootView style={styles.flex}>
      <SafeAreaProvider>
        <ThemeProvider>
          <AppLockGate />
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  splash: {
    flex: 1,
    backgroundColor: DARK_PALETTE.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 8,
  },
  splashLogo: {
    width: 96,
    height: 96,
    marginBottom: 8,
  },
  brand: {
    color: DARK_PALETTE.accent,
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: 3,
  },
  tagline: {
    color: DARK_PALETTE.textMuted,
    fontSize: 13,
    letterSpacing: 0.6,
  },
  spinner: {
    marginTop: 24,
  },
  errorBox: {
    marginTop: 24,
    gap: 12,
    alignItems: 'center',
  },
  errorText: {
    color: DARK_PALETTE.danger,
    textAlign: 'center',
    fontSize: 13,
  },
  lockScreen: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 12 },
  lockLogo: { width: 112, height: 112, marginBottom: 8 },
  lockTitle: { fontSize: 23, fontWeight: '800' },
  lockSubtitle: { fontSize: 14, textAlign: 'center', marginBottom: 12 },
});
