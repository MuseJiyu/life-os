import React from 'react';
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { useTheme } from '@/theme/ThemeContext';
import { radius, spacing } from '@/theme/tokens';

interface CardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  variant?: 'default' | 'alt' | 'accent' | 'glass' | 'warm' | 'emerald';
  padded?: boolean;
}

export function Card({
  children,
  style,
  onPress,
  variant = 'default',
  padded = true,
}: CardProps) {
  const { colors, isDark } = useTheme();

  const backgroundColor =
    variant === 'alt'
      ? colors.surfaceAlt
      : variant === 'accent'
      ? colors.accentSoft
      : variant === 'glass'
      ? colors.glass
      : variant === 'warm'
      ? isDark
        ? 'rgba(180, 83, 9, 0.22)'
        : 'rgba(245, 158, 11, 0.12)'
      : variant === 'emerald'
      ? isDark
        ? 'rgba(6, 78, 59, 0.35)'
        : 'rgba(16, 185, 129, 0.10)'
      : colors.surface;

  const borderColor =
    variant === 'accent'
      ? colors.accent
      : variant === 'warm'
      ? isDark
        ? 'rgba(245, 158, 11, 0.35)'
        : 'rgba(217, 119, 6, 0.25)'
      : variant === 'emerald'
      ? isDark
        ? 'rgba(16, 185, 129, 0.32)'
        : 'rgba(5, 150, 105, 0.25)'
      : variant === 'glass'
      ? colors.glassBorder
      : colors.border;

  const cardStyle = [
    styles.card,
    {
      backgroundColor,
      borderColor,
      padding: padded ? spacing.lg : 0,
    },
    style,
  ];

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [cardStyle, pressed && styles.pressed]}
      >
        {children}
      </Pressable>
    );
  }

  return <View style={cardStyle}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  pressed: {
    opacity: 0.86,
    transform: [{ scale: 0.99 }],
  },
});
