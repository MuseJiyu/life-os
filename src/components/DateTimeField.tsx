import React, { useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeContext';
import { formatDisplayDate, parseDateKey, toDateKey } from '@/utils/dates';
import { radius, spacing, typography } from '@/theme/tokens';

type Props = {
  label: string;
  value: string;
  mode: 'date' | 'time';
  onChange: (value: string) => void;
  optional?: boolean;
};

function dateFromValue(value: string, mode: Props['mode']): Date {
  if (mode === 'date') return value ? parseDateKey(value) : new Date();
  const [hours = '9', minutes = '0'] = value.split(':');
  const date = new Date();
  date.setHours(Number(hours), Number(minutes), 0, 0);
  return date;
}

function serialize(date: Date, mode: Props['mode']): string {
  return mode === 'date'
    ? toDateKey(date)
    : `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export function DateTimeField({ label, value, mode, onChange, optional = false }: Props) {
  const { colors } = useTheme();
  const [iosOpen, setIosOpen] = useState(false);
  const [draft, setDraft] = useState(() => dateFromValue(value, mode));
  const shownValue = value
    ? mode === 'date'
      ? formatDisplayDate(value)
      : value
    : 'Not set';

  const open = () => {
    const initial = dateFromValue(value, mode);
    setDraft(initial);
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: initial,
        mode,
        is24Hour: true,
        onChange: (event, date) => {
          if (event.type === 'set' && date) onChange(serialize(date, mode));
        },
      });
    } else {
      setIosOpen(true);
    }
  };

  return (
    <View style={styles.wrap}>
      <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${shownValue}. Tap to choose.`}
          onPress={open}
          style={[styles.field, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}
        >
          <Text style={[styles.value, { color: value ? colors.text : colors.textMuted }]}>{shownValue}</Text>
          <Ionicons name={mode === 'date' ? 'calendar-outline' : 'time-outline'} size={19} color={colors.accent} />
        </Pressable>
        {optional && value ? (
          <Pressable accessibilityRole="button" accessibilityLabel={`Clear ${label}`} onPress={() => onChange('')} style={styles.clear}>
            <Ionicons name="close-circle" size={20} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>
      {Platform.OS === 'ios' ? (
        <Modal visible={iosOpen} transparent animationType="fade" onRequestClose={() => setIosOpen(false)}>
          <View style={[styles.backdrop, { backgroundColor: colors.overlay }]}>
            <View style={[styles.iosPanel, { backgroundColor: colors.backgroundElevated, borderColor: colors.border }]}>
              <View style={styles.iosHeader}>
                <Pressable onPress={() => setIosOpen(false)}><Text style={[styles.action, { color: colors.textSecondary }]}>Cancel</Text></Pressable>
                <Text style={[styles.iosTitle, { color: colors.text }]}>{label}</Text>
                <Pressable onPress={() => { onChange(serialize(draft, mode)); setIosOpen(false); }}><Text style={[styles.action, { color: colors.accent }]}>Done</Text></Pressable>
              </View>
              <DateTimePicker value={draft} mode={mode} display="spinner" onChange={(_, date) => date && setDraft(date)} />
            </View>
          </View>
        </Modal>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  label: { ...typography.caption },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  field: { minHeight: 46, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: spacing.md, flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  value: { ...typography.body },
  clear: { padding: spacing.xs, minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  backdrop: { flex: 1, justifyContent: 'center', padding: spacing.lg },
  iosPanel: { borderWidth: 1, borderRadius: radius.lg, padding: spacing.md },
  iosHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  iosTitle: { ...typography.bodyMedium },
  action: { ...typography.bodyMedium, paddingVertical: spacing.sm },
});
