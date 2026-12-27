import React, { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '@/components/Screen';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';
import { DateTimeField } from '@/components/DateTimeField';
import { Badge } from '@/components/Badge';
import { EmptyState } from '@/components/EmptyState';
import { SubScreenHeader } from '@/components/SectionHeader';
import { useTheme } from '@/theme/ThemeContext';
import { typography } from '@/theme/tokens';
import { useDecisionsStore } from '@/store/decisionsStore';
import { isValidDateKey } from '@/utils/dates';
import { requireNonEmpty } from '@/utils/validation';

export default function DecisionDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const decisions = useDecisionsStore((s) => s.decisions);
  const editDecision = useDecisionsStore((s) => s.editDecision);
  const removeDecision = useDecisionsStore((s) => s.removeDecision);

  const decision = decisions.find((d) => d.id === id);

  const [title, setTitle] = useState('');
  const [decidedAt, setDecidedAt] = useState('');
  const [situation, setSituation] = useState('');
  const [options, setOptions] = useState('');
  const [consequences, setConsequences] = useState('');
  const [chosenOption, setChosenOption] = useState('');
  const [reason, setReason] = useState('');
  const [expectedOutcome, setExpectedOutcome] = useState('');
  const [actualOutcome, setActualOutcome] = useState('');
  const [lessonsLearned, setLessonsLearned] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!decision) return;
    // The decision record arrives from the SQLite-backed store after the route mounts.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTitle(decision.title);
    setDecidedAt(decision.decidedAt);
    setSituation(decision.situation);
    setOptions(decision.options);
    setConsequences(decision.consequences);
    setChosenOption(decision.chosenOption);
    setReason(decision.reason);
    setExpectedOutcome(decision.expectedOutcome);
    setActualOutcome(decision.actualOutcome);
    setLessonsLearned(decision.lessonsLearned);
  }, [decision]);

  if (!decision) {
    return (
      <Screen>
        <SubScreenHeader title="Decision" onBack={() => router.back()} />
        <EmptyState
          icon="alert-circle-outline"
          title="Decision not found"
          description="It may have been deleted."
          actionLabel="Go Back"
          onAction={() => router.back()}
        />
      </Screen>
    );
  }

  const handleSave = async () => {
    const firstErr = [
      requireNonEmpty(title, 'Decision title', 120),
      requireNonEmpty(situation, 'Situation', 2000),
      requireNonEmpty(options, 'Options', 2000),
      requireNonEmpty(consequences, 'Consequences', 2000),
      requireNonEmpty(chosenOption, 'Chosen option', 500),
      requireNonEmpty(reason, 'Reason', 2000),
      requireNonEmpty(expectedOutcome, 'Expected outcome', 2000),
    ].find(Boolean);

    if (firstErr) {
      setError(firstErr);
      return;
    }
    if (!isValidDateKey(decidedAt.trim())) {
      setError('Date must be in YYYY-MM-DD format.');
      return;
    }

    await editDecision(decision.id, {
      title,
      decidedAt: decidedAt.trim(),
      situation,
      options,
      consequences,
      chosenOption,
      reason,
      expectedOutcome,
      actualOutcome,
      lessonsLearned,
    });
    Alert.alert('Saved', 'Decision record updated.');
  };

  const confirmDelete = () => {
    Alert.alert('Delete decision?', `Permanently delete "${decision.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await removeDecision(decision.id);
          router.back();
        },
      },
    ]);
  };

  return (
    <Screen keyboardAvoiding mood="decisions">
      <SubScreenHeader
        title="Review Decision"
        subtitle={decision.decidedAt}
        onBack={() => router.back()}
        rightIcon="trash-outline"
        rightAccessibilityLabel="Delete decision"
        onRightPress={confirmDelete}
      />

      <Badge
        label={decision.status === 'reviewed' ? 'REVIEWED' : 'OPEN FOR REVIEW'}
        tone={decision.status === 'reviewed' ? 'success' : 'accent'}
      />

      <Input label="Decision title" value={title} onChangeText={setTitle} />
      <DateTimeField label="Decision date" mode="date" value={decidedAt} onChange={setDecidedAt} />
      <Input label="Situation" value={situation} onChangeText={setSituation} multiline />
      <Input label="Available options" value={options} onChangeText={setOptions} multiline />
      <Input label="Potential consequences" value={consequences} onChangeText={setConsequences} multiline />
      <Input label="Chosen option" value={chosenOption} onChangeText={setChosenOption} />
      <Input label="Reason for decision" value={reason} onChangeText={setReason} multiline />
      <Input label="Expected outcome" value={expectedOutcome} onChangeText={setExpectedOutcome} multiline />
      <Input label="Actual outcome" value={actualOutcome} onChangeText={setActualOutcome} multiline placeholder="What actually happened?" />
      <Input label="Lessons learned" value={lessonsLearned} onChangeText={setLessonsLearned} multiline placeholder="What would you do differently next time?" />

      {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}

      <Button label="Save Updates" onPress={() => void handleSave()} fullWidth size="lg" />
      <Button label="Delete Decision" variant="danger" onPress={confirmDelete} fullWidth />
    </Screen>
  );
}

const styles = StyleSheet.create({
  error: { ...typography.caption },
});
