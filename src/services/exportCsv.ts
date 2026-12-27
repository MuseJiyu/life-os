import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { listTransactions } from '@/database/repositories/financeRepo';
import { listJournalEntries } from '@/database/repositories/journalRepo';
import { todayKey } from '@/utils/dates';

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function exportTransactionsCsv(): Promise<{ count: number; shared: boolean }> {
  const transactions = await listTransactions();
  const header = [
    'Date',
    'Type',
    'Currency',
    'Amount',
    'Category',
    'Title',
    'Note',
  ].join(',');

  const lines = transactions.map((t) => {
    const amount =
      t.currency === 'USD' ? (t.amountMinor / 100).toFixed(2) : String(Math.round(t.amountMinor));
    return [
      escapeCsvCell(t.date),
      escapeCsvCell(t.type),
      escapeCsvCell(t.currency),
      escapeCsvCell(amount),
      escapeCsvCell(t.categoryName ?? 'Uncategorized'),
      escapeCsvCell(t.title),
      escapeCsvCell(t.note),
    ].join(',');
  });

  const csv = [header, ...lines].join('\n');
  const file = new File(Paths.cache, `life-os-transactions-${todayKey()}.csv`);
  file.write(csv);

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(file.uri, {
      mimeType: 'text/csv',
      dialogTitle: 'Export Transactions CSV',
      UTI: 'public.comma-separated-values-text',
    });
  }

  return { count: transactions.length, shared: canShare };
}

export async function exportJournalMarkdown(): Promise<{ count: number; shared: boolean }> {
  const entries = await listJournalEntries();
  const sections = entries.map((e) =>
    [
      `## ${e.date}`,
      '',
      `**1. What did I accomplish today?**`,
      e.accomplished || '_—_',
      '',
      `**2. What did I fail to accomplish?**`,
      e.failedToAccomplish || '_—_',
      '',
      `**3. What mistakes did I make?**`,
      e.mistakes || '_—_',
      '',
      `**4. What did I learn?**`,
      e.learned || '_—_',
      '',
      `**5. What should I improve tomorrow?**`,
      e.improveTomorrow || '_—_',
      '',
      '---',
      '',
    ].join('\n')
  );

  const content = [`# LIFE OS — Personal Journal Export (${todayKey()})`, '', ...sections].join(
    '\n'
  );
  const file = new File(Paths.cache, `life-os-journal-${todayKey()}.md`);
  file.write(content);

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(file.uri, {
      mimeType: 'text/markdown',
      dialogTitle: 'Export Personal Journal',
    });
  }

  return { count: entries.length, shared: canShare };
}
