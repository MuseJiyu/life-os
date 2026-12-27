import { create } from 'zustand';
import { JournalEntry } from '@/types';
import {
  deleteJournalEntryByDate,
  listJournalEntries,
  upsertJournalEntry,
} from '@/database/repositories/journalRepo';

interface JournalState {
  entries: JournalEntry[];
  searchQuery: string;
  loaded: boolean;
  refresh: (search?: string) => Promise<void>;
  setSearchQuery: (query: string) => Promise<void>;
  saveEntry: (input: {
    date: string;
    title: string;
    tag: string;
    accomplished: string;
    failedToAccomplish: string;
    mistakes: string;
    learned: string;
    improveTomorrow: string;
  }) => Promise<JournalEntry>;
  removeEntry: (date: string) => Promise<void>;
}

export const useJournalStore = create<JournalState>((set, get) => ({
  entries: [],
  searchQuery: '',
  loaded: false,

  refresh: async (search) => {
    const q = search ?? get().searchQuery;
    const entries = await listJournalEntries(q);
    set({ entries, searchQuery: q, loaded: true });
  },

  setSearchQuery: async (query) => {
    set({ searchQuery: query });
    await get().refresh(query);
  },

  saveEntry: async (input) => {
    const entry = await upsertJournalEntry(input);
    await get().refresh();
    return entry;
  },

  removeEntry: async (date) => {
    await deleteJournalEntryByDate(date);
    await get().refresh();
  },
}));
