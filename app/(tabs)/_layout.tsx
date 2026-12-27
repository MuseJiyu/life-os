import React from 'react';
import { Platform, StyleSheet } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/ThemeContext';
import { DARK_ATMOSPHERE, DomainMood, LIGHT_ATMOSPHERE } from '@/theme/tokens';

export default function TabsLayout() {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomOffset = Math.max(insets.bottom, 12);
  const atmosphere = isDark ? DARK_ATMOSPHERE : LIGHT_ATMOSPHERE;
  const domainTab = (mood: DomainMood) => ({
    tabBarActiveTintColor: atmosphere[mood].accent,
    tabBarActiveBackgroundColor: atmosphere[mood].glow,
  });

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          position: 'absolute',
          left: 14,
          right: 14,
          bottom: bottomOffset,
          height: 62,
          paddingTop: 6,
          paddingBottom: 8,
          borderRadius: 26,
          backgroundColor: colors.tabBarGlass,
          borderTopWidth: 1,
          borderWidth: 1,
          borderColor: colors.glassBorder,
          borderTopColor: isDark ? 'rgba(255, 255, 255, 0.18)' : colors.glassBorder,
          elevation: 12,
          ...Platform.select({
            ios: {
              shadowColor: '#000',
              shadowOpacity: 0.35,
              shadowRadius: 16,
              shadowOffset: { width: 0, height: 8 },
            },
          }),
        },
        tabBarLabelStyle: {
          fontSize: 10.5,
          fontWeight: '600',
        },
        tabBarItemStyle: styles.tabItem,
        sceneStyle: {
          backgroundColor: colors.background,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons
              name={focused ? 'grid' : 'grid-outline'}
              size={size - 3}
              color={typeof color === 'string' ? color : colors.accent}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="habits"
        options={{
          title: 'Habits',
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons
              name={focused ? 'flame' : 'flame-outline'}
              size={size - 2}
              color={typeof color === 'string' ? color : colors.accent}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="finance"
        options={{
          title: 'Money',
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons
              name={focused ? 'wallet' : 'wallet-outline'}
              size={size - 2}
              color={typeof color === 'string' ? color : colors.accent}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="islamic"
        options={{
          title: 'Islamic',
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons
              name={focused ? 'moon' : 'moon-outline'}
              size={size - 3}
              color={typeof color === 'string' ? color : colors.accent}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="tasks"
        options={{
          title: 'Tasks',
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons
              name={focused ? 'checkbox' : 'checkbox-outline'}
              size={size - 2}
              color={typeof color === 'string' ? color : colors.accent}
            />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabItem: {
    borderRadius: 20,
    marginHorizontal: 2,
    marginVertical: 2,
  },
});
