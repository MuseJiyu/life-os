import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/Button';
import { ModalSheet } from '@/components/ModalSheet';
import { SegmentedControl } from '@/components/SegmentedControl';
import { useSettingsStore } from '@/store/settingsStore';
import { useTheme } from '@/theme/ThemeContext';
import { radius, spacing, typography } from '@/theme/tokens';
import { saveGettingStartedSeen } from '@/database/repositories/settingsRepo';

const MODULES = [
  { icon: 'flame-outline' as const, title: 'Habits', detail: 'Track daily, weekly, and monthly routines.' },
  { icon: 'checkbox-outline' as const, title: 'Tasks & Focus', detail: 'Organize priorities and study sessions.' },
  { icon: 'wallet-outline' as const, title: 'Money', detail: 'Track USD, Sl.Sh, budgets, and savings goals.' },
  { icon: 'moon-outline' as const, title: 'Islamic', detail: 'Record prayers and Quran reading progress.' },
  { icon: 'journal-outline' as const, title: 'Journal & Decisions', detail: 'Reflect and review important choices.' },
];

export function GettingStartedGuide({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const { colors } = useTheme();
  const theme = useSettingsStore((state) => state.settings.theme);
  const setTheme = useSettingsStore((state) => state.setTheme);
  const [step, setStep] = useState(0);

  const close = async () => {
    await saveGettingStartedSeen(true);
    setStep(0);
    onClose();
  };

  return (
    <ModalSheet visible={visible} title="Getting started" onClose={() => void close()} dismissible={false}>
      <View accessible accessibilityRole="progressbar" accessibilityLabel={`Getting started, step ${step + 1} of 3`} accessibilityValue={{ min: 1, max: 3, now: step + 1 }} style={styles.progressRow}>
        {[0, 1, 2].map((index) => (
          <View key={index} style={[styles.progressSegment, { backgroundColor: index <= step ? colors.accent : colors.surfaceAlt }]} />
        ))}
        <Text style={[styles.stepLabel, { color: colors.textMuted }]}>Step {step + 1} of 3</Text>
      </View>

      {step === 0 ? (
        <View style={styles.stepContent}>
          <View style={[styles.hero, { backgroundColor: colors.accentSoft, borderColor: colors.glassBorder }]}>
            <View style={[styles.heroIcon, { backgroundColor: colors.surface }]}>
              <Ionicons name="sparkles-outline" size={25} color={colors.accent} />
            </View>
            <Text style={[styles.heading, { color: colors.text }]}>Make space for what matters</Text>
            <Text style={[styles.body, { color: colors.textSecondary }]}>LIFE OS brings your routines, tasks, money, reflections, and goals together in one place.</Text>
          </View>
          <View style={[styles.note, { borderColor: colors.border, backgroundColor: colors.surfaceAlt }]}>
            <Ionicons name="phone-portrait-outline" size={20} color={colors.success} />
            <View style={styles.noteCopy}>
              <Text style={[styles.noteTitle, { color: colors.text }]}>Your entries stay on this phone</Text>
              <Text style={[styles.noteText, { color: colors.textMuted }]}>There is no account or cloud sync. Use Settings to export a backup. LIFE OS won’t add sample activity.</Text>
            </View>
          </View>
          <View style={styles.appearance}>
            <Text style={[styles.noteTitle, { color: colors.text }]}>Choose your appearance</Text>
            <SegmentedControl
              options={[
                { value: 'dark', label: 'Dark' },
                { value: 'light', label: 'White' },
              ]}
              value={theme}
              onChange={(value) => void setTheme(value)}
            />
          </View>
        </View>
      ) : null}

      {step === 1 ? (
        <View style={styles.stepContent}>
          <Text style={[styles.heading, { color: colors.text }]}>Find your tools</Text>
          <Text style={[styles.body, { color: colors.textSecondary }]}>Use the bottom tabs for everyday tracking. Open Quick Access on Home for the other sections.</Text>
          <View style={styles.moduleList}>
            {MODULES.map((item) => (
              <View key={item.title} style={[styles.moduleRow, { borderColor: colors.border, backgroundColor: colors.surfaceAlt }]}>
                <View style={[styles.iconCircle, { backgroundColor: colors.accentSoft }]}>
                  <Ionicons name={item.icon} size={18} color={colors.accent} />
                </View>
                <View style={styles.moduleText}>
                  <Text style={[styles.moduleTitle, { color: colors.text }]}>{item.title}</Text>
                  <Text style={[styles.moduleDetail, { color: colors.textMuted }]}>{item.detail}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {step === 2 ? (
        <View style={styles.stepContent}>
          <Text style={[styles.heading, { color: colors.text }]}>Start with one real entry</Text>
          <Text style={[styles.body, { color: colors.textSecondary }]}>Choose one action below. You can change or remove your entries later.</Text>
          <View style={[styles.note, { borderColor: colors.border, backgroundColor: colors.surfaceAlt }]}>
            <Ionicons name="checkmark-circle-outline" size={20} color={colors.success} />
            <View style={styles.noteCopy}>
              <Text style={[styles.noteTitle, { color: colors.text }]}>You’re ready to begin</Text>
              <Text style={[styles.noteText, { color: colors.textMuted }]}>After you finish, choose a section from the tabs or Quick Access. Start with one real entry and build from there.</Text>
            </View>
          </View>
        </View>
      ) : null}

      <View style={styles.footer}>
        {step > 0 ? (
          <Button label="Back" variant="secondary" onPress={() => setStep((current) => current - 1)} style={styles.footerButton} />
        ) : null}
        {step < 2 ? (
          <Button label="Next" icon="arrow-forward" onPress={() => setStep((current) => current + 1)} style={styles.footerButton} />
        ) : (
          <Button label="Finish" onPress={() => void close()} style={styles.footerButton} />
        )}
      </View>
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  progressSegment: { height: 5, flex: 1, borderRadius: radius.pill },
  stepLabel: { ...typography.micro, marginLeft: spacing.xs },
  stepContent: { gap: spacing.md },
  hero: { borderWidth: 1, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md },
  heroIcon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  heading: { ...typography.h2 },
  body: { ...typography.body, lineHeight: 22 },
  note: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md, borderWidth: 1, borderRadius: radius.lg, padding: spacing.md },
  noteCopy: { flex: 1, gap: spacing.xs },
  noteTitle: { ...typography.bodyMedium },
  noteText: { ...typography.caption, lineHeight: 19 },
  appearance: { gap: spacing.sm },
  moduleList: { gap: spacing.sm },
  moduleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderWidth: 1, borderRadius: radius.md, padding: spacing.sm },
  iconCircle: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  moduleText: { flex: 1, gap: 2 },
  moduleTitle: { ...typography.bodyMedium },
  moduleDetail: { ...typography.caption, lineHeight: 17 },
  footer: { flexDirection: 'row', gap: spacing.sm },
  footerButton: { flex: 1 },
});
