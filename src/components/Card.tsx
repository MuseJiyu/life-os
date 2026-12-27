import React from 'react';
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '@/theme/ThemeContext';
import { radius, spacing } from '@/theme/tokens';

interface CardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  variant?: 'default' | 'alt' | 'accent' | 'glass' | 'warm' | 'emerald';
  padded?: boolean;
}

type Gradient = [string, string];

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
      : variant === 'warm' || variant === 'emerald'
      ? 'transparent'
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

  // Warm (amber -> copper) and emerald cards use a soft diagonal gradient.
  const gradient: Gradient | null =
    variant === 'warm'
      ? isDark
        ? ['rgba(217, 119, 6, 0.28)', 'rgba(124, 45, 18, 0.30)']
        : ['rgba(245, 158, 11, 0.16)', 'rgba(234, 88, 12, 0.08)']
      : variant === 'emerald'
      ? isDark
        ? ['rgba(16, 185, 129, 0.26)', 'rgba(6, 78, 59, 0.34)']
        : ['rgba(16, 185, 129, 0.14)', 'rgba(5, 150, 105, 0.06)']
      : null;

  const highlight = isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(255, 255, 255, 0.9)';

  const cardStyle = [
    styles.card,
    {
      backgroundColor,
      borderColor,
      padding: padded ? spacing.lg : 0,
    },
    style,
  ];

  const content = (
    <>
      {gradient ? (
        <LinearGradient
          colors={gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
      ) : null}
      <View
        pointerEvents="none"
        style={[styles.topHighlight, { backgroundColor: highlight }]}
      />
      {children}
    </>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [cardStyle, pressed && styles.pressed]}
      >
        {content}
      </Pressable>
    );
  }

  return <View style={cardStyle}>{content}</View>;
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  topHighlight: {
    position: 'absolute',
    top: 0,
    left: radius.lg,
    right: radius.lg,
    height: 1,
  },
  pressed: {
    opacity: 0.86,
    transform: [{ scale: 0.99 }],
  },
});
