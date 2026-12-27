import React from 'react';
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { useTheme } from '@/theme/ThemeContext';
import { radius, spacing } from '@/theme/tokens';

interface CardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  variant?: 'default' | 'alt' | 'accent';
  padded?: boolean;
}

export function Card({
  children,
  style,
  onPress,
  variant = 'default',
  padded = true,
}: CardProps) {
  const { colors } = useTheme();

  const backgroundColor =
    variant === 'alt'
      ? colors.surfaceAlt
      : variant === 'accent'
      ? colors.accentSoft
      : colors.surface;

  const borderColor = variant === 'accent' ? colors.accent : colors.border;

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
