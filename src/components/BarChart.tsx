import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/theme/ThemeContext';
import { radius, typography } from '@/theme/tokens';

interface ProgressBarProps {
  progress: number | null; // 0..1 or null if unrecorded
  color?: string;
  height?: number;
}

export function ProgressBar({ progress, color, height = 8 }: ProgressBarProps) {
  const { colors } = useTheme();
  const clamped = progress === null ? 0 : Math.max(0, Math.min(1, progress));

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={progress === null ? 'Progress not recorded' : `Progress ${Math.round(clamped * 100)} percent`}
      accessibilityValue={progress === null ? undefined : { min: 0, max: 100, now: Math.round(clamped * 100) }}
      style={[
        styles.track,
        {
          height,
          backgroundColor: colors.surfaceAlt,
        },
      ]}
    >
      <View
        style={[
          styles.fill,
          {
            width: `${clamped * 100}%`,
            backgroundColor: color ?? colors.accent,
            height,
          },
        ]}
      />
    </View>
  );
}

interface SimpleBarDatum {
  label: string;
  value: number;
  color?: string;
}

export function MiniBarChart({
  data,
  height = 110,
  emptyLabel = 'No recorded data yet',
}: {
  data: SimpleBarDatum[];
  height?: number;
  emptyLabel?: string;
}) {
  const { colors } = useTheme();
  const maxVal = Math.max(0, ...data.map((d) => d.value));

  if (data.length === 0 || maxVal === 0) {
    return (
      <View style={[styles.emptyChart, { height, backgroundColor: colors.surfaceAlt }]}>
        <Text style={[styles.emptyText, { color: colors.textMuted }]}>{emptyLabel}</Text>
      </View>
    );
  }

  const maxBarHeight = height - 26;

  return (
    <View style={[styles.chartRow, { height }]}>
      {data.map((d, idx) => {
        const barH = d.value > 0 ? Math.max(4, Math.round((d.value / maxVal) * maxBarHeight)) : 3;
        return (
          <View key={`${d.label}-${idx}`} accessible accessibilityRole="image" accessibilityLabel={`${d.label}: ${d.value}`} style={styles.barCol}>
            <View style={[styles.barWrap, { height: maxBarHeight }]}>
              <View
                style={[
                  styles.bar,
                  {
                    height: barH,
                    backgroundColor: d.value > 0 ? d.color ?? colors.accent : colors.border,
                  },
                ]}
              />
            </View>
            <Text style={[styles.barLabel, { color: colors.textMuted }]} numberOfLines={1}>
              {d.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  fill: {
    borderRadius: radius.pill,
  },
  emptyChart: {
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    ...typography.caption,
  },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 4,
  },
  barCol: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  barWrap: {
    width: '100%',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  bar: {
    width: '62%',
    maxWidth: 26,
    borderRadius: 4,
  },
  barLabel: {
    fontSize: 10,
    fontWeight: '500',
  },
});
