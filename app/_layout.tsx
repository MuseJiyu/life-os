import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';
import { Stack } from 'expo-router';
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
          animation: 'slide_from_right',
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
    void boot();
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
          <RootNavigator />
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
});
