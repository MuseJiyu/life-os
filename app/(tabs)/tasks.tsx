import React, { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { Badge } from '@/components/Badge';
import { EmptyState } from '@/components/EmptyState';
import { ModalSheet } from '@/components/ModalSheet';
import { SegmentedControl } from '@/components/SegmentedControl';
import { SectionHeader } from '@/components/SectionHeader';
import { DateTimeField } from '@/components/DateTimeField';
import { FocusTimer } from '@/components/FocusTimer';
import { useTheme } from '@/theme/ThemeContext';
import { radius, spacing, typography } from '@/theme/tokens';
import { useTasksStore } from '@/store/tasksStore';
import { Task, TaskPriority } from '@/types';
import { formatDisplayDate, isOverdue, isValidDateKey, todayKey } from '@/utils/dates';
import { requireNonEmpty } from '@/utils/validation';

type TaskFilter = 'pending' | 'today' | 'overdue' | 'completed';

export default function TasksScreen() {
  const { colors } = useTheme();
  const tasks = useTasksStore((s) => s.tasks);
  const addTask = useTasksStore((s) => s.addTask);
  const editTask = useTasksStore((s) => s.editTask);
  const toggleTask = useTasksStore((s) => s.toggleTask);
  const toggleTopThree = useTasksStore((s) => s.toggleTopThree);
  const removeTask = useTasksStore((s) => s.removeTask);
  const refresh = useTasksStore((s) => s.refresh);

  const [filter, setFilter] = useState<TaskFilter>('pending');
  const [refreshing, setRefreshing] = useState(false);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDate, setDueDate] = useState('');
  const [pinTopThree, setPinTopThree] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const today = todayKey();

  const topThreeTasks = useMemo(
    () => tasks.filter((t) => t.topThreeDate === today),
    [tasks, today]
  );

  const filteredTasks = useMemo(() => {
    switch (filter) {
      case 'today':
        return tasks.filter(
          (t) => t.dueDate === today || t.topThreeDate === today
        );
      case 'overdue':
        return tasks.filter((t) => isOverdue(t.dueDate, t.isCompleted));
      case 'completed':
        return tasks.filter((t) => t.isCompleted);
      case 'pending':
      default:
        return tasks.filter((t) => !t.isCompleted);
    }
  }, [tasks, filter, today]);

  const overdueCount = useMemo(
    () => tasks.filter((t) => isOverdue(t.dueDate, t.isCompleted)).length,
    [tasks]
  );

  const openCreate = () => {
    setEditingTask(null);
    setTitle('');
    setDescription('');
    setPriority('medium');
    setDueDate(today);
    setPinTopThree(topThreeTasks.length < 3);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (task: Task) => {
    setEditingTask(task);
    setTitle(task.title);
    setDescription(task.description);
    setPriority(task.priority);
    setDueDate(task.dueDate ?? '');
    setPinTopThree(task.topThreeDate === today);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async () => {
    const err = requireNonEmpty(title, 'Task title', 120);
    if (err) {
      setFormError(err);
      return;
    }
    const cleanDue = dueDate.trim();
    if (cleanDue && !isValidDateKey(cleanDue)) {
      setFormError('Due date must be YYYY-MM-DD or left empty.');
      return;
    }

    const alreadyPinned = editingTask?.topThreeDate === today;
    if (pinTopThree && !alreadyPinned && topThreeTasks.length >= 3) {
      setFormError('Already 3 top priorities pinned for today. Unpin one first.');
      return;
    }

    const payload = {
      title,
      description,
      priority,
      dueDate: cleanDue || null,
      topThreeDate: pinTopThree ? today : null,
    };

    if (editingTask) {
      await editTask(editingTask.id, payload);
    } else {
      await addTask(payload);
    }
    setModalOpen(false);
  };

  const handleTogglePin = async (task: Task) => {
    const result = await toggleTopThree(task.id, today);
    if (!result.ok && result.reason) {
      Alert.alert('Top 3 limit', result.reason);
    }
  };

  const confirmDelete = (task: Task) => {
    Alert.alert('Delete task?', `Permanently delete "${task.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => void removeTask(task.id) },
    ]);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  };

  const priorityTone = (p: TaskPriority) =>
    p === 'high' ? 'danger' : p === 'medium' ? 'warning' : 'neutral';

  return (
    <Screen mood="tasks" onRefresh={() => void handleRefresh()} refreshing={refreshing}>
      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.title, { color: colors.text }]}>Tasks</Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            {tasks.filter((t) => !t.isCompleted).length} pending
            {overdueCount > 0 ? ` · ${overdueCount} overdue` : ''}
          </Text>
        </View>
        <Button label="New" icon="add" size="sm" onPress={openCreate} />
      </View>

      {/* Top 3 Daily Focus Card */}
      <Card variant="accent" style={styles.topCard}>
        <View style={styles.topHead}>
          <Ionicons name="star" size={18} color={colors.accent} />
          <Text style={[styles.topTitle, { color: colors.text }]}>
            Today’s 3 Most Important ({topThreeTasks.length}/3)
          </Text>
        </View>
        {topThreeTasks.length === 0 ? (
          <Text style={[styles.topEmpty, { color: colors.textSecondary }]}>
            Tap the star icon on any task below to lock in your top 3 priorities for today.
          </Text>
        ) : (
          topThreeTasks.map((t) => (
            <View key={t.id} style={styles.topRow}>
              <Pressable accessibilityRole="checkbox" accessibilityLabel={t.title} accessibilityState={{ checked: t.isCompleted }} onPress={() => void toggleTask(t.id, !t.isCompleted)} hitSlop={6} style={styles.iconButton}>
                <Ionicons
                  name={t.isCompleted ? 'checkmark-circle' : 'ellipse-outline'}
                  size={20}
                  color={t.isCompleted ? colors.success : colors.accent}
                />
              </Pressable>
              <Text
                numberOfLines={1}
                style={[
                  styles.topItemText,
                  {
                    color: t.isCompleted ? colors.textMuted : colors.text,
                    textDecorationLine: t.isCompleted ? 'line-through' : 'none',
                  },
                ]}
              >
                {t.title}
              </Text>
              <Pressable accessibilityRole="button" accessibilityLabel={`Unpin ${t.title} from today’s top priorities`} onPress={() => void handleTogglePin(t)} hitSlop={8} style={styles.iconButton}>
                <Ionicons name="star" size={18} color={colors.accent} />
              </Pressable>
            </View>
          ))
        )}
      </Card>

      <FocusTimer />

      <SegmentedControl
        options={[
          { value: 'pending', label: 'Pending' },
          { value: 'today', label: 'Today' },
          { value: 'overdue', label: overdueCount > 0 ? `Late (${overdueCount})` : 'Late' },
          { value: 'completed', label: 'Done' },
        ]}
        value={filter}
        onChange={setFilter}
      />

      <SectionHeader title={`${filter.charAt(0).toUpperCase() + filter.slice(1)} Tasks`} />

      {filteredTasks.length === 0 ? (
        <EmptyState
          icon="checkbox-outline"
          title="No tasks here"
          description={
            filter === 'overdue'
              ? 'You are all caught up—no overdue tasks.'
              : filter === 'completed'
              ? 'Completed tasks will appear here.'
              : 'Add a task and prioritize your day with clarity.'
          }
          actionLabel={filter !== 'overdue' ? 'Create Task' : undefined}
          onAction={filter !== 'overdue' ? openCreate : undefined}
        />
      ) : (
        filteredTasks.map((task) => {
          const late = isOverdue(task.dueDate, task.isCompleted);
          const pinned = task.topThreeDate === today;
          return (
            <Card key={task.id} style={styles.taskCard}>
              <View style={styles.taskRow}>
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityLabel={task.title}
                  accessibilityState={{ checked: task.isCompleted }}
                  onPress={() => void toggleTask(task.id, !task.isCompleted)}
                  hitSlop={8}
                  style={styles.iconButton}
                >
                  <Ionicons
                    name={task.isCompleted ? 'checkmark-circle' : 'ellipse-outline'}
                    size={24}
                    color={
                      task.isCompleted
                        ? colors.success
                        : late
                        ? colors.danger
                        : colors.accent
                    }
                  />
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel={`Edit task: ${task.title}`} style={styles.taskBody} onPress={() => openEdit(task)}>
                  <Text
                    style={[
                      styles.taskTitle,
                      {
                        color: task.isCompleted ? colors.textMuted : colors.text,
                        textDecorationLine: task.isCompleted ? 'line-through' : 'none',
                      },
                    ]}
                  >
                    {task.title}
                  </Text>
                  {task.description ? (
                    <Text
                      style={[styles.taskDesc, { color: colors.textMuted }]}
                      numberOfLines={2}
                    >
                      {task.description}
                    </Text>
                  ) : null}
                  <View style={styles.metaRow}>
                    <Badge label={task.priority.toUpperCase()} tone={priorityTone(task.priority)} />
                    {late ? <Badge label="OVERDUE" tone="danger" /> : null}
                    {task.dueDate ? (
                      <Text style={[styles.dueText, { color: late ? colors.danger : colors.textMuted }]}>
                        {formatDisplayDate(task.dueDate)}
                      </Text>
                    ) : null}
                  </View>
                </Pressable>
                <View style={styles.taskActions}>
                  <Pressable accessibilityRole="button" accessibilityLabel={`${pinned ? 'Unpin' : 'Pin'} ${task.title} ${pinned ? 'from' : 'to'} today’s top priorities`} accessibilityState={{ selected: pinned }} onPress={() => void handleTogglePin(task)} hitSlop={8} style={styles.iconButton}>
                    <Ionicons
                      name={pinned ? 'star' : 'star-outline'}
                      size={19}
                      color={pinned ? colors.accent : colors.textMuted}
                    />
                  </Pressable>
                  <Pressable accessibilityRole="button" accessibilityLabel={`Delete task: ${task.title}`} onPress={() => confirmDelete(task)} hitSlop={8} style={styles.iconButton}>
                    <Ionicons name="trash-outline" size={18} color={colors.danger} />
                  </Pressable>
                </View>
              </View>
            </Card>
          );
        })
      )}

      <ModalSheet
        visible={modalOpen}
        title={editingTask ? 'Edit Task' : 'New Task'}
        onClose={() => setModalOpen(false)}
      >
        <Input
          label="Task title"
          placeholder="What needs to get done?"
          value={title}
          onChangeText={(t) => {
            setTitle(t);
            setFormError(null);
          }}
        />
        <Input
          label="Description (optional)"
          placeholder="Notes or steps"
          value={description}
          onChangeText={setDescription}
          multiline
        />
        <View style={styles.fieldBlock}>
          <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Priority</Text>
          <SegmentedControl
            options={[
              { value: 'low', label: 'Low' },
              { value: 'medium', label: 'Medium' },
              { value: 'high', label: 'High' },
            ]}
            value={priority}
            onChange={setPriority}
          />
        </View>
        <DateTimeField label="Due date (optional)" mode="date" value={dueDate} onChange={(d) => { setDueDate(d); setFormError(null); }} optional />
        <Pressable
          onPress={() => setPinTopThree((v) => !v)}
          style={[
            styles.pinToggle,
            {
              backgroundColor: pinTopThree ? colors.accentSoft : colors.surfaceAlt,
              borderColor: pinTopThree ? colors.accent : colors.border,
            },
          ]}
        >
          <Ionicons
            name={pinTopThree ? 'star' : 'star-outline'}
            size={18}
            color={pinTopThree ? colors.accent : colors.textMuted}
          />
          <Text style={[styles.pinText, { color: pinTopThree ? colors.accent : colors.textSecondary }]}>
            Pin as one of Today’s Top 3 Tasks
          </Text>
        </Pressable>
        {formError ? (
          <Text style={[styles.errorText, { color: colors.danger }]}>{formError}</Text>
        ) : null}
        <Button
          label={editingTask ? 'Save Changes' : 'Create Task'}
          onPress={() => void handleSave()}
          fullWidth
          size="lg"
        />
      </ModalSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: { ...typography.h1 },
  subtitle: { ...typography.caption },
  topCard: { gap: spacing.sm },
  topHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  topTitle: { ...typography.h3 },
  topEmpty: { ...typography.caption },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 2 },
  topItemText: { ...typography.bodyMedium, flex: 1 },
  taskCard: { paddingVertical: spacing.md },
  taskRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  taskBody: { flex: 1, gap: 4 },
  taskTitle: { ...typography.bodyMedium },
  taskDesc: { ...typography.caption },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 2 },
  dueText: { fontSize: 11, fontWeight: '500' },
  taskActions: { gap: spacing.md, alignItems: 'center', paddingTop: 2 },
  iconButton: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  fieldBlock: { gap: 6 },
  fieldLabel: { ...typography.caption },
  pinToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  pinText: { ...typography.bodyMedium },
  errorText: { ...typography.caption },
});
