import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeContext';
import { radius, spacing, typography } from '@/theme/tokens';
import {
  formatDayNumber,
  formatMonthLabel,
  getFirstWeekdayOfMonth,
  getMonthDays,
  todayKey,
} from '@/utils/dates';

export type CalendarDayTone = 'success' | 'danger' | 'accent' | 'warning' | 'none';

interface CalendarGridProps {
  monthKey: string;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  selectedDate?: string;
  onSelectDate: (dateKey: string) => void;
  getDayTone?: (dateKey: string) => CalendarDayTone;
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export function CalendarGrid({
  monthKey,
  onPrevMonth,
  onNextMonth,
  selectedDate,
  onSelectDate,
  getDayTone,
}: CalendarGridProps) {
  const { colors } = useTheme();
  const days = getMonthDays(monthKey);
  const offset = getFirstWeekdayOfMonth(monthKey);
  const today = todayKey();

  const cells: Array<string | null> = [
    ...Array.from({ length: offset }, () => null),
    ...days,
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const toneBg = (tone: CalendarDayTone) => {
    switch (tone) {
      case 'success':
        return colors.successSoft;
      case 'danger':
        return colors.dangerSoft;
      case 'accent':
        return colors.accentSoft;
      case 'warning':
        return colors.warningSoft;
      default:
        return 'transparent';
    }
  };

  const toneDot = (tone: CalendarDayTone) => {
    switch (tone) {
      case 'success':
        return colors.success;
      case 'danger':
        return colors.danger;
      case 'accent':
        return colors.accent;
      case 'warning':
        return colors.warning;
      default:
        return 'transparent';
    }
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.monthHeader}>
        <Pressable onPress={onPrevMonth} hitSlop={10} style={styles.navBtn}>
          <Ionicons name="chevron-back" size={20} color={colors.text} />
        </Pressable>
        <Text style={[styles.monthLabel, { color: colors.text }]}>
          {formatMonthLabel(monthKey)}
        </Text>
        <Pressable onPress={onNextMonth} hitSlop={10} style={styles.navBtn}>
          <Ionicons name="chevron-forward" size={20} color={colors.text} />
        </Pressable>
      </View>

      <View style={styles.weekRow}>
        {WEEKDAYS.map((wd) => (
          <Text key={wd} style={[styles.weekday, { color: colors.textMuted }]}>
            {wd}
          </Text>
        ))}
      </View>

      <View style={styles.grid}>
        {cells.map((dateKey, idx) => {
          if (!dateKey) {
            return <View key={`empty-${idx}`} style={styles.cell} />;
          }
          const tone = getDayTone ? getDayTone(dateKey) : 'none';
          const isSelected = selectedDate === dateKey;
          const isToday = dateKey === today;

          return (
            <Pressable
              key={dateKey}
              onPress={() => onSelectDate(dateKey)}
              style={[
                styles.cell,
                styles.dayCell,
                {
                  backgroundColor: isSelected ? colors.accent : toneBg(tone),
                  borderColor: isSelected
                    ? colors.accent
                    : isToday
                    ? colors.accent
                    : 'transparent',
                  borderWidth: isToday || isSelected ? 1 : 0,
                },
              ]}
            >
              <Text
                style={[
                  styles.dayNum,
                  {
                    color: isSelected ? colors.accentText : colors.text,
                    fontWeight: isToday || isSelected ? '700' : '500',
                  },
                ]}
              >
                {formatDayNumber(dateKey)}
              </Text>
              {!isSelected && tone !== 'none' ? (
                <View style={[styles.dot, { backgroundColor: toneDot(tone) }]} />
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.sm,
  },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xs,
  },
  navBtn: {
    padding: 6,
  },
  monthLabel: {
    ...typography.h3,
  },
  weekRow: {
    flexDirection: 'row',
  },
  weekday: {
    flex: 1,
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '600',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cell: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCell: {
    borderRadius: radius.sm,
    gap: 2,
  },
  dayNum: {
    fontSize: 13,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
});
