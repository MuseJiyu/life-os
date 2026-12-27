import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useTheme } from '@/theme/ThemeContext';

interface ProgressRingProps {
  size?: number;
  strokeWidth?: number;
  progress: number | null; // 0..1, or null when nothing recorded yet
  label?: string;
  sublabel?: string;
  color?: string;
}

export function ProgressRing({
  size = 96,
  strokeWidth = 9,
  progress,
  label,
  sublabel,
  color,
}: ProgressRingProps) {
  const { colors } = useTheme();
  const clamped = progress === null ? 0 : Math.max(0, Math.min(1, progress));
  const r = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * r;
  const offset = circumference * (1 - clamped);
  const strokeColor = color ?? colors.accent;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${label ?? (progress === null ? 'No progress recorded' : `${Math.round(clamped * 100)} percent complete`)}${sublabel ? `, ${sublabel}` : ''}`}
      style={[styles.wrap, { width: size, height: size }]}
    >
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={colors.surfaceAlt}
          strokeWidth={strokeWidth}
          fill="none"
        />
        {progress !== null && clamped > 0 ? (
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            fill="none"
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={offset}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        ) : null}
      </Svg>
      <View style={styles.center}>
        <Text style={[styles.label, { color: colors.text, fontSize: size * 0.22 }]}>
          {label ?? (progress === null ? '—' : `${Math.round(clamped * 100)}%`)}
        </Text>
        {sublabel ? (
          <Text style={[styles.sublabel, { color: colors.textMuted }]} numberOfLines={1}>
            {sublabel}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  label: {
    fontWeight: '700',
  },
  sublabel: {
    fontSize: 10,
    fontWeight: '500',
    marginTop: 1,
  },
});
