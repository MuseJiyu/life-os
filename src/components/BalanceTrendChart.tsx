import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { BalanceTrendPoint } from '@/database/repositories/financeRepo';
import { formatMonthLabel } from '@/utils/dates';
import { formatMoney } from '@/utils/currency';
import { CurrencyCode } from '@/types';
import { useTheme } from '@/theme/ThemeContext';

export function BalanceTrendChart({ data, color, currency }: { data: BalanceTrendPoint[]; color: string; currency: CurrencyCode }) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(300);
  const height = 112;
  const inset = 9;
  const values = data.map((point) => point.balanceMinor);
  const rawMin = values.length > 0 ? Math.min(...values) : 0;
  const rawMax = values.length > 0 ? Math.max(...values) : 0;
  const spread = Math.max(1, rawMax - rawMin);
  const min = rawMin - spread * 0.08;
  const max = rawMax + spread * 0.08;
  const points = data.map((point, index) => {
    const x = inset + (index / Math.max(1, data.length - 1)) * (width - inset * 2);
    const y = height - inset - ((point.balanceMinor - min) / Math.max(1, max - min)) * (height - inset * 2);
    return { x, y };
  });
  const curve = points.length > 0
    ? points.slice(1).reduce((path, point, index) => {
        const previous = points[index];
        const dx = point.x - previous.x;
        return path + ' C ' + String(previous.x + dx / 3) + ' ' + String(previous.y) +
          ' ' + String(previous.x + (dx * 2) / 3) + ' ' + String(point.y) +
          ' ' + String(point.x) + ' ' + String(point.y);
      }, 'M ' + String(points[0].x) + ' ' + String(points[0].y))
    : '';

  return (
    <View
      accessible={data.length > 0}
      accessibilityRole="image"
      accessibilityLabel={data.length > 0
        ? `Balance trend in ${currency}: ${data.map((point) => `${formatMonthLabel(point.monthKey)} ${formatMoney(point.balanceMinor, currency)}`).join(', ')}`
        : undefined}
      style={styles.wrap}
      onLayout={(event) => {
        const nextWidth = Math.max(100, event.nativeEvent.layout.width);
        if (nextWidth !== width) setWidth(nextWidth);
      }}
    >
      {data.length === 0 ? (
        <Text style={[styles.empty, { color: colors.textMuted }]}>No balance history recorded yet.</Text>
      ) : (
        <>
          <Svg width={width} height={height}>
            <Path d={curve} fill="none" stroke={color} strokeWidth={9} strokeOpacity={0.17} strokeLinecap="round" />
            <Path d={curve} fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" />
            {points.map((point, index) => (
              <Circle key={data[index].monthKey} cx={point.x} cy={point.y} r={index === points.length - 1 ? 4 : 2.5} fill={color} />
            ))}
          </Svg>
          <View style={styles.axisLabels}>
            <Text style={[styles.axisText, { color: colors.textMuted }]}>{formatMonthLabel(data[0].monthKey)}</Text>
            <Text style={[styles.axisText, { color: colors.textMuted }]}>{formatMonthLabel(data[data.length - 1].monthKey)}</Text>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%', minHeight: 112 },
  empty: { paddingVertical: 12, fontSize: 13 },
  axisLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  axisText: { fontSize: 10 },
});
