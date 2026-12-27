import React, { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '@/components/Screen';
import { Input } from '@/components/Input';
import { DateTimeField } from '@/components/DateTimeField';
import { Button } from '@/components/Button';
import { SubScreenHeader } from '@/components/SectionHeader';
import { useTheme } from '@/theme/ThemeContext';
import { typography } from '@/theme/tokens';
import { useJournalStore } from '@/store/journalStore';
import { getJournalByDate } from '@/database/repositories/journalRepo';
import { formatDisplayDate, isValidDateKey, todayKey } from '@/utils/dates';

export default function JournalEditorScreen() {
  const { date } = useLocalSearchParams<{ date: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const saveEntry = useJournalStore((s) => s.saveEntry);
  const removeEntry = useJournalStore((s) => s.removeEntry);

  const dateKey = date && isValidDateKey(date) ? date : todayKey();

  const [title, setTitle] = useState('');
  const [tag, setTag] = useState('');
  const [accomplished, setAccomplished] = useState('');
  const [failedToAccomplish, setFailedToAccomplish] = useState('');
  const [mistakes, setMistakes] = useState('');
  const [learned, setLearned] = useState('');
  const [improveTomorrow, setImproveTomorrow] = useState('');
  const [exists, setExists] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      const entry = await getJournalByDate(dateKey);
      if (entry) {
        setTitle(entry.title);
        setTag(entry.tag);
        setAccomplished(entry.accomplished);
        setFailedToAccomplish(entry.failedToAccomplish);
        setMistakes(entry.mistakes);
        setLearned(entry.learned);
        setImproveTomorrow(entry.improveTomorrow);
        setExists(true);
      } else {
        setTitle('');
        setTag('');
        setAccomplished('');
        setFailedToAccomplish('');
        setMistakes('');
        setLearned('');
        setImproveTomorrow('');
        setExists(false);
      }
    })();
  }, [dateKey]);

  const handleSave = async () => {
    const anyText = [
      title,
      tag,
      accomplished,
      failedToAccomplish,
      mistakes,
      learned,
      improveTomorrow,
    ].some((s) => s.trim().length > 0);

    if (!anyText) {
      setError('Write at least one reflection before saving.');
      return;
    }

    await saveEntry({
      date: dateKey,
      title,
      tag,
      accomplished,
      failedToAccomplish,
      mistakes,
      learned,
      improveTomorrow,
    });
    setExists(true);
    setError(null);
    Alert.alert('Saved', `Reflection saved for ${formatDisplayDate(dateKey)}.`);
  };

  const confirmDelete = () => {
    Alert.alert(
      'Delete reflection?',
      `Permanently remove the journal entry for ${formatDisplayDate(dateKey)}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await removeEntry(dateKey);
            router.back();
          },
        },
      ]
    );
  };

  return (
    <Screen keyboardAvoiding mood="journal">
      <SubScreenHeader
        title="Daily Reflection"
        subtitle={formatDisplayDate(dateKey)}
        onBack={() => router.back()}
        rightIcon={exists ? 'trash-outline' : undefined}
        rightAccessibilityLabel="Delete journal entry"
        onRightPress={exists ? confirmDelete : undefined}
      />

      <DateTimeField
        label="Reflection date"
        mode="date"
        value={dateKey}
        onChange={(nextDate) => router.replace(`/journal/${nextDate}`)}
      />

      <Input
        label="Title"
        placeholder="A short name for today"
        value={title}
        onChangeText={setTitle}
      />
      <Input
        label="Tag"
        placeholder="e.g. work, family, health"
        value={tag}
        onChangeText={setTag}
      />
      <Input
        label="1. What did I accomplish today?"
        placeholder="Be honest and specific about your wins"
        value={accomplished}
        onChangeText={setAccomplished}
        multiline
      />
      <Input
        label="2. What did I fail to accomplish?"
        placeholder="Unfinished priorities or skipped commitments"
        value={failedToAccomplish}
        onChangeText={setFailedToAccomplish}
        multiline
      />
      <Input
        label="3. What mistakes did I make?"
        placeholder="Habits, choices, or distractions to own up to"
        value={mistakes}
        onChangeText={setMistakes}
        multiline
      />
      <Input
        label="4. What did I learn?"
        placeholder="Insights, knowledge, or self-awareness gained today"
        value={learned}
        onChangeText={setLearned}
        multiline
      />
      <Input
        label="5. What should I improve tomorrow?"
        placeholder="One clear, actionable adjustment for tomorrow"
        value={improveTomorrow}
        onChangeText={setImproveTomorrow}
        multiline
      />

      {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}

      <Button label="Save Reflection" onPress={() => void handleSave()} fullWidth size="lg" />
      {exists ? (
        <Button label="Delete Entry" variant="danger" onPress={confirmDelete} fullWidth />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  error: { ...typography.caption },
});
