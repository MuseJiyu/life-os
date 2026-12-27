import React from 'react';
import { ActivityIndicator, Pressable, StyleProp, StyleSheet, Text, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeContext';
import { radius, spacing } from '@/theme/tokens';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';
  size?: 'sm' | 'md' | 'lg';
  icon?: keyof typeof Ionicons.glyphMap;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  fullWidth?: boolean;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  disabled = false,
  loading = false,
  style,
  fullWidth = false,
}: ButtonProps) {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const pressScale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pressScale.get() }],
  }));

  const bg =
    variant === 'primary'
      ? colors.accent
      : variant === 'secondary'
      ? colors.surfaceAlt
      : variant === 'danger'
      ? colors.dangerSoft
      : variant === 'success'
      ? colors.successSoft
      : 'transparent';

  const borderColor =
    variant === 'secondary'
      ? colors.borderStrong
      : variant === 'danger'
      ? colors.danger
      : variant === 'success'
      ? colors.success
      : variant === 'ghost'
      ? 'transparent'
      : colors.accent;

  const fg =
    variant === 'primary'
      ? colors.accentText
      : variant === 'danger'
      ? colors.danger
      : variant === 'success'
      ? colors.success
      : variant === 'ghost'
      ? colors.accent
      : colors.text;

  const verticalPad = size === 'sm' ? 8 : size === 'lg' ? 14 : 11;
  const horizontalPad = size === 'sm' ? 12 : size === 'lg' ? 20 : 16;
  const fontSize = size === 'sm' ? 13 : size === 'lg' ? 16 : 14;

  return (
    <Animated.View style={[animatedStyle, fullWidth && styles.fullWidth]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: disabled || loading, busy: loading }}
        onPress={onPress}
        onPressIn={() =>
          pressScale.set(reduceMotion || disabled || loading ? 1 : withSpring(0.975, { damping: 17, stiffness: 260 }))
        }
        onPressOut={() => pressScale.set(reduceMotion ? 1 : withSpring(1, { damping: 17, stiffness: 260 }))}
        disabled={disabled || loading}
        style={({ pressed }) => [
          styles.button,
          {
            backgroundColor: bg,
            borderColor,
            borderWidth: variant === 'ghost' ? 0 : 1,
            paddingVertical: verticalPad,
            paddingHorizontal: horizontalPad,
            opacity: disabled ? 0.45 : pressed ? 0.82 : 1,
            alignSelf: fullWidth ? 'stretch' : 'auto',
          },
          style,
        ]}
      >
        {loading ? (
          <ActivityIndicator size="small" color={fg} />
        ) : (
          <>
            {icon ? <Ionicons name={icon} size={fontSize + 3} color={fg} /> : null}
            <Text style={[styles.label, { color: fg, fontSize }]}>{label}</Text>
          </>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 44,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs + 2,
  },
  fullWidth: { alignSelf: 'stretch' },
  label: {
    fontWeight: '600',
    flexShrink: 1,
    textAlign: 'center',
  },
});
