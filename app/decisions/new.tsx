import React, { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '@/components/Screen';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';
import { DateTimeField } from '@/components/DateTimeField';
import { SubScreenHeader } from '@/components/SectionHeader';
import { useTheme } from '@/theme/ThemeContext';
import { typography } from '@/theme/tokens';
import { useDecisionsStore } from '@/store/decisionsStore';
import { isValidDateKey, todayKey } from '@/utils/dates';
import { requireNonEmpty } from '@/utils/validation';

export default function NewDecisionScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const addDecision = useDecisionsStore((s) => s.addDecision);

  const [title, setTitle] = useState('');
  const [decidedAt, setDecidedAt] = useState(todayKey());
  const [situation, setSituation] = useState('');
  const [options, setOptions] = useState('');
  const [consequences, setConsequences] = useState('');
  const [chosenOption, setChosenOption] = useState('');
  const [reason, setReason] = useState('');
  const [expectedOutcome, setExpectedOutcome] = useState('');
  const [actualOutcome, setActualOutcome] = useState('');
  const [lessonsLearned, setLessonsLearned] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    const Checks: (string | null)[] = [
      requireNonEmpty(title, 'Decision title', 120),
      requireNonEmpty(situation, 'Situation description', 2000),
      requireNonEmpty(options, 'Available options', 2000),
      requireNonEmpty(consequences, 'Potential consequences', 2000),
      requireNonEmpty(chosenOption, 'Chosen option', 500),
      requireNonEmpty(reason, 'Reason for decision', 2000),
      requireNonEmpty(expectedOutcome, 'Expected outcome', 2000),
    ];
    const firstErr = Checks.find(Boolean);
    if (firstErr) {
      setError(firstErr);
      return;
    }
    if (!isValidDateKey(decidedAt.trim())) {
      setError('Date must be in YYYY-MM-DD format.');
      return;
    }

    await addDecision({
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
    router.back();
  };

  return (
    <Screen keyboardAvoiding mood="decisions">
      <SubScreenHeader
        title="New Decision"
        subtitle="Capture your thinking honestly"
        onBack={() => router.back()}
      />

      <Input label="1. Decision title *" value={title} onChangeText={setTitle} placeholder="e.g., Switch laptop vs keep repairing" />
      <DateTimeField label="Decision date" mode="date" value={decidedAt} onChange={setDecidedAt} />
      <Input label="2. Description of the situation *" value={situation} onChangeText={setSituation} multiline placeholder="What context led to this decision?" />
      <Input label="3. Available options *" value={options} onChangeText={setOptions} multiline placeholder="List the real options you considered" />
      <Input label="4. Potential consequences *" value={consequences} onChangeText={setConsequences} multiline placeholder="Upsides, risks, trade-offs" />
      <Input label="5. Chosen option *" value={chosenOption} onChangeText={setChosenOption} placeholder="What did you choose?" />
      <Input label="6. Reason for the decision *" value={reason} onChangeText={setReason} multiline placeholder="Why this option over the others?" />
      <Input label="7. Expected outcome *" value={expectedOutcome} onChangeText={setExpectedOutcome} multiline placeholder="What do you expect to happen?" />
      <Input label="8. Actual outcome (optional — fill later)" value={actualOutcome} onChangeText={setActualOutcome} multiline placeholder="Leave empty until you review it" />
      <Input label="9. Lessons learned (optional — fill later)" value={lessonsLearned} onChangeText={setLessonsLearned} multiline placeholder="What did this teach you?" />

      {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}

      <Button label="Save Decision" onPress={() => void handleSave()} fullWidth size="lg" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  error: { ...typography.caption },
});
