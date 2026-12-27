import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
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
  });
  const tabIcon = (
    mood: DomainMood,
    focused: boolean,
    size: number,
    activeIcon: keyof typeof Ionicons.glyphMap,
    inactiveIcon: keyof typeof Ionicons.glyphMap
  ) => (
    <View
      style={[
        styles.iconPill,
        {
          backgroundColor: focused ? atmosphere[mood].glow : 'transparent',
        },
      ]}
    >
      <Ionicons
        name={focused ? activeIcon : inactiveIcon}
        size={size - 2}
        color={focused ? atmosphere[mood].accent : colors.textMuted}
      />
    </View>
  );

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
          ...domainTab('dashboard'),
          tabBarIcon: ({ focused, size }) => tabIcon('dashboard', focused, size, 'grid', 'grid-outline'),
        }}
      />
      <Tabs.Screen
        name="habits"
        options={{
          title: 'Habits',
          ...domainTab('habits'),
          tabBarIcon: ({ focused, size }) => tabIcon('habits', focused, size, 'flame', 'flame-outline'),
        }}
      />
      <Tabs.Screen
        name="finance"
        options={{
          title: 'Money',
          ...domainTab('finance'),
          tabBarIcon: ({ focused, size }) => tabIcon('finance', focused, size, 'wallet', 'wallet-outline'),
        }}
      />
      <Tabs.Screen
        name="islamic"
        options={{
          title: 'Islamic',
          ...domainTab('islamic'),
          tabBarIcon: ({ focused, size }) => tabIcon('islamic', focused, size, 'moon', 'moon-outline'),
        }}
      />
      <Tabs.Screen
        name="tasks"
        options={{
          title: 'Tasks',
          ...domainTab('tasks'),
          tabBarIcon: ({ focused, size }) => tabIcon('tasks', focused, size, 'checkbox', 'checkbox-outline'),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabItem: {
    borderRadius: 999,
    overflow: 'hidden',
    marginHorizontal: 2,
    marginVertical: 2,
  },
  iconPill: {
    width: 42,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
