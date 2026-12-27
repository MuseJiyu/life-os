import React, { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { Badge } from '@/components/Badge';
import { EmptyState } from '@/components/EmptyState';
import { ModalSheet } from '@/components/ModalSheet';
import { SegmentedControl } from '@/components/SegmentedControl';
import { ProgressBar } from '@/components/BarChart';
import { SectionHeader } from '@/components/SectionHeader';
import { useTheme } from '@/theme/ThemeContext';
import { radius, spacing, typography } from '@/theme/tokens';
import { useFinanceStore } from '@/store/financeStore';
import { useSettingsStore } from '@/store/settingsStore';
import { CurrencyCode, SavingsGoal, Transaction, TransactionType } from '@/types';
import {
  addMonths,
  formatDisplayDate,
  formatMonthLabel,
  isValidDateKey,
  todayKey,
} from '@/utils/dates';
import {
  estimateEquivalentMinor,
  formatMoney,
  minorToInputString,
  parseAmountToMinor,
} from '@/utils/currency';
import { requireNonEmpty } from '@/utils/validation';

export default function FinanceScreen() {
  const { colors } = useTheme();
  const settings = useSettingsStore((s) => s.settings);

  const categories = useFinanceStore((s) => s.categories);
  const transactions = useFinanceStore((s) => s.transactions);
  const savingsGoals = useFinanceStore((s) => s.savingsGoals);
  const usdSummary = useFinanceStore((s) => s.usdSummary);
  const slshSummary = useFinanceStore((s) => s.slshSummary);
  const usdSpending = useFinanceStore((s) => s.usdSpending);
  const slshSpending = useFinanceStore((s) => s.slshSpending);
  const selectedMonth = useFinanceStore((s) => s.selectedMonth);
  const setSelectedMonth = useFinanceStore((s) => s.setSelectedMonth);
  const refresh = useFinanceStore((s) => s.refresh);
  const addTransaction = useFinanceStore((s) => s.addTransaction);
  const editTransaction = useFinanceStore((s) => s.editTransaction);
  const removeTransaction = useFinanceStore((s) => s.removeTransaction);
  const addCategory = useFinanceStore((s) => s.addCategory);
  const addGoal = useFinanceStore((s) => s.addGoal);
  const removeGoal = useFinanceStore((s) => s.removeGoal);
  const contributeToGoal = useFinanceStore((s) => s.contributeToGoal);

  const [currency, setCurrency] = useState<CurrencyCode>(settings.defaultCurrency);
  const [showEstimate, setShowEstimate] = useState(false);
  const [section, setSection] = useState<'overview' | 'history' | 'savings'>('overview');
  const [refreshing, setRefreshing] = useState(false);

  // Transaction modal state
  const [txnModalOpen, setTxnModalOpen] = useState(false);
  const [editingTxn, setEditingTxn] = useState<Transaction | null>(null);
  const [txnType, setTxnType] = useState<TransactionType>('expense');
  const [txnCurrency, setTxnCurrency] = useState<CurrencyCode>(settings.defaultCurrency);
  const [txnAmount, setTxnAmount] = useState('');
  const [txnTitle, setTxnTitle] = useState('');
  const [txnNote, setTxnNote] = useState('');
  const [txnDate, setTxnDate] = useState(todayKey());
  const [txnCategoryId, setTxnCategoryId] = useState<string | null>(null);
  const [txnError, setTxnError] = useState<string | null>(null);
  const [newCategoryName, setNewCategoryName] = useState('');

  // Savings goal modal
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalDeadline, setGoalDeadline] = useState('');
  const [goalNote, setGoalNote] = useState('');
  const [goalError, setGoalError] = useState<string | null>(null);

  // Contribution modal
  const [contribGoal, setContribGoal] = useState<SavingsGoal | null>(null);
  const [contribAmount, setContribAmount] = useState('');
  const [contribNote, setContribNote] = useState('');
  const [contribError, setContribError] = useState<string | null>(null);

  const activeSummary = currency === 'USD' ? usdSummary : slshSummary;
  const activeSpending = currency === 'USD' ? usdSpending : slshSpending;
  const activeTransactions = useMemo(
    () => transactions.filter((t) => t.currency === currency),
    [transactions, currency]
  );
  const activeGoals = useMemo(
    () => savingsGoals.filter((g) => g.currency === currency),
    [savingsGoals, currency]
  );
  const filteredCategories = useMemo(
    () => categories.filter((c) => c.type === txnType),
    [categories, txnType]
  );

  const maxSpend = useMemo(
    () => Math.max(0, ...activeSpending.map((s) => s.totalMinor)),
    [activeSpending]
  );

  const estimate = showEstimate
    ? estimateEquivalentMinor(
        activeSummary.balanceMinor,
        currency,
        settings.exchangeRateSlshPerUsd
      )
    : null;

  const openAddTxn = (type: TransactionType = 'expense') => {
    setEditingTxn(null);
    setTxnType(type);
    setTxnCurrency(currency);
    setTxnAmount('');
    setTxnTitle('');
    setTxnNote('');
    setTxnDate(todayKey());
    const firstCat = categories.find((c) => c.type === type);
    setTxnCategoryId(firstCat?.id ?? null);
    setNewCategoryName('');
    setTxnError(null);
    setTxnModalOpen(true);
  };

  const openEditTxn = (txn: Transaction) => {
    setEditingTxn(txn);
    setTxnType(txn.type);
    setTxnCurrency(txn.currency);
    setTxnAmount(minorToInputString(txn.amountMinor, txn.currency));
    setTxnTitle(txn.title);
    setTxnNote(txn.note);
    setTxnDate(txn.date);
    setTxnCategoryId(txn.categoryId);
    setNewCategoryName('');
    setTxnError(null);
    setTxnModalOpen(true);
  };

  const handleSaveTxn = async () => {
    const titleErr = requireNonEmpty(txnTitle, 'Description', 100);
    if (titleErr) {
      setTxnError(titleErr);
      return;
    }
    const minor = parseAmountToMinor(txnAmount, txnCurrency);
    if (minor === null) {
      setTxnError(
        txnCurrency === 'USD'
          ? 'Enter a valid positive USD amount (e.g., 12.50).'
          : 'Enter a valid positive Sl.Sh amount (e.g., 50000).'
      );
      return;
    }
    if (!isValidDateKey(txnDate.trim())) {
      setTxnError('Date must be in YYYY-MM-DD format.');
      return;
    }

    const payload = {
      type: txnType,
      currency: txnCurrency,
      amountMinor: minor,
      categoryId: txnCategoryId,
      title: txnTitle,
      note: txnNote,
      date: txnDate.trim(),
    };

    if (editingTxn) {
      await editTransaction(editingTxn.id, payload);
    } else {
      await addTransaction(payload);
    }
    setCurrency(txnCurrency);
    setTxnModalOpen(false);
  };

  const handleAddInlineCategory = async () => {
    const err = requireNonEmpty(newCategoryName, 'Category name', 32);
    if (err) {
      setTxnError(err);
      return;
    }
    try {
      const created = await addCategory({
        name: newCategoryName,
        type: txnType,
        color: txnType === 'income' ? colors.success : colors.accent,
      });
      setTxnCategoryId(created.id);
      setNewCategoryName('');
      setTxnError(null);
    } catch {
      setTxnError('Category already exists.');
    }
  };

  const confirmDeleteTxn = (txn: Transaction) => {
    Alert.alert(
      'Delete transaction?',
      `Remove "${txn.title}" (${formatMoney(txn.amountMinor, txn.currency)})?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => void removeTransaction(txn.id) },
      ]
    );
  };

  const handleSaveGoal = async () => {
    const err = requireNonEmpty(goalTitle, 'Goal title', 80);
    if (err) {
      setGoalError(err);
      return;
    }
    const targetMinor = parseAmountToMinor(goalTarget, currency);
    if (targetMinor === null) {
      setGoalError(`Enter a valid target amount in ${currency}.`);
      return;
    }
    if (goalDeadline.trim() && !isValidDateKey(goalDeadline.trim())) {
      setGoalError('Deadline must be YYYY-MM-DD or left empty.');
      return;
    }

    await addGoal({
      title: goalTitle,
      currency,
      targetMinor,
      deadline: goalDeadline.trim() || null,
      note: goalNote,
    });
    setGoalModalOpen(false);
  };

  const handleContribute = async () => {
    if (!contribGoal) return;
    const minor = parseAmountToMinor(contribAmount, contribGoal.currency);
    if (minor === null) {
      setContribError(`Enter a valid amount in ${contribGoal.currency}.`);
      return;
    }
    await contributeToGoal({
      goalId: contribGoal.id,
      amountMinor: minor,
      date: todayKey(),
      note: contribNote,
    });
    setContribGoal(null);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <Screen mood="finance" onRefresh={() => void handleRefresh()} refreshing={refreshing}>
      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.title, { color: colors.text }]}>Money</Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            Separate USD & Sl.Sh ledgers
          </Text>
        </View>
        <Button label="Add" icon="add" size="sm" onPress={() => openAddTxn('expense')} />
      </View>

      {/* Currency Switcher (strict separation) */}
      <SegmentedControl
        options={[
          { value: 'USD', label: 'USD ($)' },
          { value: 'SLSH', label: 'Sl.Sh' },
        ]}
        value={currency}
        onChange={setCurrency}
      />

      {/* Month Switcher */}
      <View
        style={[
          styles.monthBar,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Pressable
          onPress={() => void setSelectedMonth(addMonths(selectedMonth, -1))}
          hitSlop={10}
        >
          <Ionicons name="chevron-back" size={20} color={colors.text} />
        </Pressable>
        <Text style={[styles.monthText, { color: colors.text }]}>
          {formatMonthLabel(selectedMonth)}
        </Text>
        <Pressable
          onPress={() => void setSelectedMonth(addMonths(selectedMonth, 1))}
          hitSlop={10}
        >
          <Ionicons name="chevron-forward" size={20} color={colors.text} />
        </Pressable>
      </View>

      {/* Balance Hero */}
      <Card style={styles.balanceCard}>
        <View style={styles.balanceTop}>
          <Text style={[styles.kicker, { color: colors.textMuted }]}>
            TOTAL {currency === 'USD' ? 'USD' : 'SL.SH'} BALANCE
          </Text>
          <Badge label={currency === 'USD' ? 'USD ($)' : 'Sl.Sh'} tone="accent" />
        </View>
        <Text style={[styles.balanceVal, { color: colors.text }]}>
          {formatMoney(activeSummary.balanceMinor, currency)}
        </Text>

        {estimate ? (
          <Text style={[styles.estimateText, { color: colors.accent }]}>
            Manual estimate: ≈ {formatMoney(estimate.amountMinor, estimate.currency)} (at 1 USD ={' '}
            {settings.exchangeRateSlshPerUsd.toLocaleString()} Sl.Sh)
          </Text>
        ) : null}

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.cashflowRow}>
          <View style={styles.cfCol}>
            <Text style={[styles.cfLabel, { color: colors.textMuted }]}>Month Income</Text>
            <Text style={[styles.cfVal, { color: colors.success }]}>
              {formatMoney(activeSummary.monthIncomeMinor, currency)}
            </Text>
          </View>
          <View style={styles.cfCol}>
            <Text style={[styles.cfLabel, { color: colors.textMuted }]}>Month Expense</Text>
            <Text style={[styles.cfVal, { color: colors.danger }]}>
              {formatMoney(activeSummary.monthExpenseMinor, currency)}
            </Text>
          </View>
          <View style={styles.cfCol}>
            <Text style={[styles.cfLabel, { color: colors.textMuted }]}>Savings %</Text>
            <Text style={[styles.cfVal, { color: colors.text }]}>
              {activeSummary.monthSavingsRate === null
                ? '—'
                : `${activeSummary.monthSavingsRate}%`}
            </Text>
          </View>
        </View>

        <View style={styles.estimateToggleRow}>
          <Text style={[styles.toggleLabel, { color: colors.textMuted }]}>
            Show manual rate estimate (never mixes balances)
          </Text>
          <Switch
            value={showEstimate}
            onValueChange={setShowEstimate}
            trackColor={{ false: colors.surfaceAlt, true: colors.accentSoft }}
            thumbColor={showEstimate ? colors.accent : colors.textMuted}
          />
        </View>

        <View style={styles.quickAddRow}>
          <Button
            label="Income"
            icon="arrow-down-circle-outline"
            variant="success"
            size="sm"
            onPress={() => openAddTxn('income')}
            style={styles.flex}
          />
          <Button
            label="Expense"
            icon="arrow-up-circle-outline"
            variant="danger"
            size="sm"
            onPress={() => openAddTxn('expense')}
            style={styles.flex}
          />
        </View>
      </Card>

      {/* Section tabs */}
      <SegmentedControl
        options={[
          { value: 'overview', label: 'Charts' },
          { value: 'history', label: `History (${activeTransactions.length})` },
          { value: 'savings', label: `Goals (${activeGoals.length})` },
        ]}
        value={section}
        onChange={setSection}
      />

      {section === 'overview' ? (
        <Card style={styles.chartCard}>
          <SectionHeader title={`Spending by Category (${currency})`} />
          {activeSpending.length === 0 ? (
            <Text style={[styles.emptySmall, { color: colors.textMuted }]}>
              No {currency} expenses recorded in {formatMonthLabel(selectedMonth)}.
            </Text>
          ) : (
            activeSpending.map((row) => (
              <View key={row.categoryName} style={styles.spendRow}>
                <View style={styles.spendHead}>
                  <Text style={[styles.spendName, { color: colors.text }]}>
                    {row.categoryName}
                  </Text>
                  <Text style={[styles.spendAmt, { color: colors.textSecondary }]}>
                    {formatMoney(row.totalMinor, currency)}
                  </Text>
                </View>
                <ProgressBar
                  progress={maxSpend > 0 ? row.totalMinor / maxSpend : 0}
                  color={row.color}
                  height={8}
                />
              </View>
            ))
          )}
        </Card>
      ) : null}

      {section === 'history' ? (
        activeTransactions.length === 0 ? (
          <EmptyState
            icon="receipt-outline"
            title={`No ${currency} transactions`}
            description={`Record income or expenses in ${currency} for ${formatMonthLabel(selectedMonth)}.`}
            actionLabel="Add Transaction"
            onAction={() => openAddTxn('expense')}
          />
        ) : (
          activeTransactions.map((txn) => (
            <Card key={txn.id} style={styles.txnCard} onPress={() => openEditTxn(txn)}>
              <View style={styles.txnRow}>
                <View
                  style={[
                    styles.txnIcon,
                    {
                      backgroundColor:
                        txn.type === 'income' ? colors.successSoft : colors.dangerSoft,
                    },
                  ]}
                >
                  <Ionicons
                    name={
                      (txn.categoryIcon as keyof typeof Ionicons.glyphMap) ||
                      (txn.type === 'income' ? 'arrow-down' : 'arrow-up')
                    }
                    size={18}
                    color={txn.type === 'income' ? colors.success : colors.danger}
                  />
                </View>
                <View style={styles.txnInfo}>
                  <Text style={[styles.txnTitle, { color: colors.text }]} numberOfLines={1}>
                    {txn.title}
                  </Text>
                  <Text style={[styles.txnMeta, { color: colors.textMuted }]}>
                    {txn.categoryName ?? 'Uncategorized'} · {formatDisplayDate(txn.date)}
                  </Text>
                </View>
                <View style={styles.txnRight}>
                  <Text
                    style={[
                      styles.txnAmount,
                      { color: txn.type === 'income' ? colors.success : colors.danger },
                    ]}
                  >
                    {txn.type === 'income' ? '+' : '-'}
                    {formatMoney(txn.amountMinor, txn.currency)}
                  </Text>
                  <Pressable onPress={() => confirmDeleteTxn(txn)} hitSlop={8}>
                    <Ionicons name="trash-outline" size={16} color={colors.textMuted} />
                  </Pressable>
                </View>
              </View>
            </Card>
          ))
        )
      ) : null}

      {section === 'savings' ? (
        <View style={styles.goalSection}>
          <Button
            label={`New ${currency} Savings Goal`}
            icon="add-circle-outline"
            variant="secondary"
            onPress={() => {
              setGoalTitle('');
              setGoalTarget('');
              setGoalDeadline('');
              setGoalNote('');
              setGoalError(null);
              setGoalModalOpen(true);
            }}
            fullWidth
          />
          {activeGoals.length === 0 ? (
            <EmptyState
              icon="shield-checkmark-outline"
              title={`No ${currency} savings goals yet`}
              description="Set clear targets for emergency funds, university, or projects."
            />
          ) : (
            activeGoals.map((goal) => {
              const pct = Math.min(100, Math.round((goal.currentMinor / goal.targetMinor) * 100));
              return (
                <Card key={goal.id} style={styles.goalCard}>
                  <View style={styles.goalTop}>
                    <View style={styles.flex}>
                      <Text style={[styles.goalTitle, { color: colors.text }]}>{goal.title}</Text>
                      <Text style={[styles.goalMeta, { color: colors.textMuted }]}>
                        {formatMoney(goal.currentMinor, goal.currency)} of{' '}
                        {formatMoney(goal.targetMinor, goal.currency)} ({pct}%)
                      </Text>
                    </View>
                    <Pressable
                      onPress={() =>
                        Alert.alert('Delete goal?', `Remove "${goal.title}" and its contributions?`, [
                          { text: 'Cancel', style: 'cancel' },
                          {
                            text: 'Delete',
                            style: 'destructive',
                            onPress: () => void removeGoal(goal.id),
                          },
                        ])
                      }
                      hitSlop={8}
                    >
                      <Ionicons name="trash-outline" size={18} color={colors.danger} />
                    </Pressable>
                  </View>
                  <ProgressBar
                    progress={goal.currentMinor / goal.targetMinor}
                    color={pct >= 100 ? colors.success : colors.accent}
                  />
                  {goal.deadline ? (
                    <Text style={[styles.goalMeta, { color: colors.textMuted }]}>
                      Target date: {formatDisplayDate(goal.deadline)}
                    </Text>
                  ) : null}
                  <Button
                    label="Add Contribution"
                    size="sm"
                    variant="secondary"
                    icon="add"
                    onPress={() => {
                      setContribGoal(goal);
                      setContribAmount('');
                      setContribNote('');
                      setContribError(null);
                    }}
                  />
                </Card>
              );
            })
          )}
        </View>
      ) : null}

      {/* Transaction Modal */}
      <ModalSheet
        visible={txnModalOpen}
        title={editingTxn ? 'Edit Transaction' : 'New Transaction'}
        onClose={() => setTxnModalOpen(false)}
      >
        <SegmentedControl
          options={[
            { value: 'expense', label: 'Expense' },
            { value: 'income', label: 'Income' },
          ]}
          value={txnType}
          onChange={(t) => {
            setTxnType(t);
            const first = categories.find((c) => c.type === t);
            setTxnCategoryId(first?.id ?? null);
          }}
        />
        <SegmentedControl
          options={[
            { value: 'USD', label: 'USD ($)' },
            { value: 'SLSH', label: 'Sl.Sh' },
          ]}
          value={txnCurrency}
          onChange={setTxnCurrency}
        />
        <Input
          label={`Amount (${txnCurrency})`}
          keyboardType="decimal-pad"
          placeholder={txnCurrency === 'USD' ? 'e.g., 12.50' : 'e.g., 50000'}
          value={txnAmount}
          onChangeText={(t) => {
            setTxnAmount(t);
            setTxnError(null);
          }}
        />
        <Input
          label="Description"
          placeholder="e.g., Lunch, Internet bundle, Allowance"
          value={txnTitle}
          onChangeText={(t) => {
            setTxnTitle(t);
            setTxnError(null);
          }}
        />
        <View style={styles.fieldBlock}>
          <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Category</Text>
          <View style={styles.chipWrap}>
            {filteredCategories.map((cat) => {
              const selected = txnCategoryId === cat.id;
              return (
                <Pressable
                  key={cat.id}
                  onPress={() => setTxnCategoryId(cat.id)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: selected ? colors.accentSoft : colors.surfaceAlt,
                      borderColor: selected ? colors.accent : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: selected ? colors.accent : colors.textSecondary },
                    ]}
                  >
                    {cat.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.inlineAddRow}>
            <View style={styles.flex}>
              <Input
                placeholder="Create new category..."
                value={newCategoryName}
                onChangeText={setNewCategoryName}
              />
            </View>
            <Button label="Add" size="sm" variant="secondary" onPress={() => void handleAddInlineCategory()} />
          </View>
        </View>
        <Input
          label="Date (YYYY-MM-DD)"
          value={txnDate}
          onChangeText={(t) => {
            setTxnDate(t);
            setTxnError(null);
          }}
        />
        <Input
          label="Note (optional)"
          placeholder="Additional details"
          value={txnNote}
          onChangeText={setTxnNote}
          multiline
        />
        {txnError ? (
          <Text style={[styles.errorText, { color: colors.danger }]}>{txnError}</Text>
        ) : null}
        <Button
          label={editingTxn ? 'Save Changes' : 'Save Transaction'}
          onPress={() => void handleSaveTxn()}
          fullWidth
          size="lg"
        />
      </ModalSheet>

      {/* Savings Goal Modal */}
      <ModalSheet
        visible={goalModalOpen}
        title={`New ${currency} Savings Goal`}
        onClose={() => setGoalModalOpen(false)}
      >
        <Input
          label="Goal title"
          placeholder="e.g., Emergency Fund, New Laptop"
          value={goalTitle}
          onChangeText={(t) => {
            setGoalTitle(t);
            setGoalError(null);
          }}
        />
        <Input
          label={`Target amount (${currency})`}
          keyboardType="decimal-pad"
          placeholder={currency === 'USD' ? 'e.g., 500' : 'e.g., 2000000'}
          value={goalTarget}
          onChangeText={(t) => {
            setGoalTarget(t);
            setGoalError(null);
          }}
        />
        <Input
          label="Deadline YYYY-MM-DD (optional)"
          placeholder="e.g., 2027-06-30"
          value={goalDeadline}
          onChangeText={setGoalDeadline}
        />
        <Input
          label="Note (optional)"
          value={goalNote}
          onChangeText={setGoalNote}
          multiline
        />
        {goalError ? (
          <Text style={[styles.errorText, { color: colors.danger }]}>{goalError}</Text>
        ) : null}
        <Button label="Create Goal" onPress={() => void handleSaveGoal()} fullWidth size="lg" />
      </ModalSheet>

      {/* Contribution Modal */}
      <ModalSheet
        visible={Boolean(contribGoal)}
        title={contribGoal ? `Add to ${contribGoal.title}` : 'Add Contribution'}
        onClose={() => setContribGoal(null)}
      >
        <Input
          label={`Amount (${contribGoal?.currency ?? currency})`}
          keyboardType="decimal-pad"
          value={contribAmount}
          onChangeText={(t) => {
            setContribAmount(t);
            setContribError(null);
          }}
        />
        <Input label="Note (optional)" value={contribNote} onChangeText={setContribNote} />
        {contribError ? (
          <Text style={[styles.errorText, { color: colors.danger }]}>{contribError}</Text>
        ) : null}
        <Button label="Save Contribution" onPress={() => void handleContribute()} fullWidth size="lg" />
      </ModalSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: { ...typography.h1 },
  subtitle: { ...typography.caption },
  monthBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  monthText: { ...typography.bodyMedium },
  balanceCard: { gap: spacing.md },
  balanceTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  kicker: { ...typography.micro, letterSpacing: 0.9 },
  balanceVal: { fontSize: 30, fontWeight: '800', letterSpacing: -0.5 },
  estimateText: { ...typography.caption },
  divider: { height: 1 },
  cashflowRow: { flexDirection: 'row', gap: spacing.sm },
  cfCol: { flex: 1, gap: 2 },
  cfLabel: { fontSize: 11 },
  cfVal: { fontSize: 14, fontWeight: '700' },
  estimateToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  toggleLabel: { fontSize: 11, flex: 1 },
  quickAddRow: { flexDirection: 'row', gap: spacing.sm },
  chartCard: { gap: spacing.md },
  emptySmall: { ...typography.body, paddingVertical: spacing.sm },
  spendRow: { gap: 6 },
  spendHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  spendName: { ...typography.bodyMedium },
  spendAmt: { ...typography.caption },
  txnCard: { paddingVertical: spacing.md },
  txnRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  txnIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txnInfo: { flex: 1, gap: 2 },
  txnTitle: { ...typography.bodyMedium },
  txnMeta: { fontSize: 11 },
  txnRight: { alignItems: 'flex-end', gap: 4 },
  txnAmount: { fontSize: 14, fontWeight: '700' },
  goalSection: { gap: spacing.md },
  goalCard: { gap: spacing.sm + 2 },
  goalTop: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  goalTitle: { ...typography.h3 },
  goalMeta: { ...typography.caption },
  fieldBlock: { gap: spacing.sm },
  fieldLabel: { ...typography.caption },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  chipText: { fontSize: 12, fontWeight: '600' },
  inlineAddRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  errorText: { ...typography.caption },
});
