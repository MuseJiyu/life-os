import { create } from 'zustand';
import {
  Category,
  Budget,
  CurrencyCode,
  CurrencySummary,
  SavingsGoal,
  Transaction,
  TransactionTemplate,
  TransactionType,
} from '@/types';
import {
  addSavingsContribution,
  BalanceTrendPoint,
  createCategory,
  createSavingsGoal,
  createTransaction,
  createTransactionTemplate,
  deleteBudget as deleteBudgetRepo,
  deleteCategory,
  deleteSavingsGoal,
  deleteTransaction,
  deleteTransactionTemplate as deleteTemplateRepo,
  getBalanceTrend,
  getCurrencySummary,
  getSpendingByCategory,
  listBudgets,
  listCategories,
  listSavingsGoals,
  listTransactions,
  listTransactionTemplates,
  saveBudget,
  updateSavingsGoal,
  updateTransaction,
  UpsertTransactionInput,
} from '@/database/repositories/financeRepo';
import { currentMonthKey } from '@/utils/dates';

export interface CategorySpend {
  categoryName: string;
  color: string;
  totalMinor: number;
}

interface FinanceState {
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  templates: TransactionTemplate[];
  usdTrend: BalanceTrendPoint[];
  slshTrend: BalanceTrendPoint[];
  savingsGoals: SavingsGoal[];
  usdSummary: CurrencySummary;
  slshSummary: CurrencySummary;
  usdSpending: CategorySpend[];
  slshSpending: CategorySpend[];
  selectedMonth: string;
  loaded: boolean;
  setSelectedMonth: (monthKey: string) => Promise<void>;
  refresh: (monthKey?: string) => Promise<void>;
  addTransaction: (input: UpsertTransactionInput) => Promise<void>;
  editTransaction: (id: string, input: UpsertTransactionInput) => Promise<void>;
  removeTransaction: (id: string) => Promise<void>;
  saveBudget: (input: { currency: CurrencyCode; categoryId: string; monthKey: string; limitMinor: number }) => Promise<void>;
  removeBudget: (id: string) => Promise<void>;
  addTemplate: (input: { title: string; type: TransactionType; currency: CurrencyCode; amountMinor: number; categoryId: string | null; note?: string }) => Promise<void>;
  removeTemplate: (id: string) => Promise<void>;
  addCategory: (input: { name: string; type: TransactionType; color?: string; icon?: string }) => Promise<Category>;
  removeCategory: (id: string) => Promise<void>;
  addGoal: (input: {
    title: string;
    currency: CurrencyCode;
    targetMinor: number;
    deadline?: string | null;
    note?: string;
  }) => Promise<void>;
  editGoal: (
    id: string,
    input: { title: string; targetMinor: number; deadline?: string | null; note?: string }
  ) => Promise<void>;
  removeGoal: (id: string) => Promise<void>;
  contributeToGoal: (input: {
    goalId: string;
    amountMinor: number;
    date: string;
    note?: string;
  }) => Promise<void>;
}

const emptySummary = (currency: CurrencyCode): CurrencySummary => ({
  currency,
  totalIncomeMinor: 0,
  totalExpenseMinor: 0,
  balanceMinor: 0,
  monthIncomeMinor: 0,
  monthExpenseMinor: 0,
  monthNetMinor: 0,
  monthSavingsRate: null,
  totalSavingsGoalsMinor: 0,
  totalSavedMinor: 0,
});

export const useFinanceStore = create<FinanceState>((set, get) => ({
  categories: [],
  transactions: [],
  budgets: [],
  templates: [],
  usdTrend: [],
  slshTrend: [],
  savingsGoals: [],
  usdSummary: emptySummary('USD'),
  slshSummary: emptySummary('SLSH'),
  usdSpending: [],
  slshSpending: [],
  selectedMonth: currentMonthKey(),
  loaded: false,

  setSelectedMonth: async (monthKey) => {
    set({ selectedMonth: monthKey });
    await get().refresh(monthKey);
  },

  refresh: async (monthKey) => {
    const month = monthKey ?? get().selectedMonth;
    const [
      categories,
      transactions,
      savingsGoals,
      usdSummary,
      slshSummary,
      usdSpending,
      slshSpending,
      usdBudgets,
      slshBudgets,
      templates,
      usdTrend,
      slshTrend,
    ] = await Promise.all([
      listCategories(),
      listTransactions({ monthKey: month }),
      listSavingsGoals(),
      getCurrencySummary('USD', month),
      getCurrencySummary('SLSH', month),
      getSpendingByCategory('USD', month),
      getSpendingByCategory('SLSH', month),
      listBudgets('USD', month),
      listBudgets('SLSH', month),
      listTransactionTemplates(),
      getBalanceTrend('USD', month),
      getBalanceTrend('SLSH', month),
    ]);

    set({
      categories,
      transactions,
      budgets: [...usdBudgets, ...slshBudgets],
      templates,
      usdTrend,
      slshTrend,
      savingsGoals,
      usdSummary,
      slshSummary,
      usdSpending,
      slshSpending,
      selectedMonth: month,
      loaded: true,
    });
  },

  addTransaction: async (input) => {
    await createTransaction(input);
    await get().refresh();
  },

  editTransaction: async (id, input) => {
    await updateTransaction(id, input);
    await get().refresh();
  },

  removeTransaction: async (id) => {
    await deleteTransaction(id);
    await get().refresh();
  },

  saveBudget: async (input) => {
    await saveBudget(input);
    await get().refresh();
  },

  removeBudget: async (id) => {
    await deleteBudgetRepo(id);
    await get().refresh();
  },

  addTemplate: async (input) => {
    await createTransactionTemplate(input);
    await get().refresh();
  },

  removeTemplate: async (id) => {
    await deleteTemplateRepo(id);
    await get().refresh();
  },

  addCategory: async (input) => {
    const cat = await createCategory(input);
    await get().refresh();
    return cat;
  },

  removeCategory: async (id) => {
    await deleteCategory(id);
    await get().refresh();
  },

  addGoal: async (input) => {
    await createSavingsGoal(input);
    await get().refresh();
  },

  editGoal: async (id, input) => {
    await updateSavingsGoal(id, input);
    await get().refresh();
  },

  removeGoal: async (id) => {
    await deleteSavingsGoal(id);
    await get().refresh();
  },

  contributeToGoal: async (input) => {
    await addSavingsContribution(input);
    await get().refresh();
  },
}));
