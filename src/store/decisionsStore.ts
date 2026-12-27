import { create } from 'zustand';
import { Decision } from '@/types';
import {
  createDecision,
  deleteDecision,
  listDecisions,
  updateDecision,
  UpsertDecisionInput,
} from '@/database/repositories/decisionsRepo';

interface DecisionsState {
  decisions: Decision[];
  loaded: boolean;
  refresh: () => Promise<void>;
  addDecision: (input: UpsertDecisionInput) => Promise<Decision>;
  editDecision: (id: string, input: UpsertDecisionInput) => Promise<void>;
  removeDecision: (id: string) => Promise<void>;
}

export const useDecisionsStore = create<DecisionsState>((set, get) => ({
  decisions: [],
  loaded: false,

  refresh: async () => {
    const decisions = await listDecisions();
    set({ decisions, loaded: true });
  },

  addDecision: async (input) => {
    const created = await createDecision(input);
    await get().refresh();
    return created;
  },

  editDecision: async (id, input) => {
    await updateDecision(id, input);
    await get().refresh();
  },

  removeDecision: async (id) => {
    await deleteDecision(id);
    await get().refresh();
  },
}));
