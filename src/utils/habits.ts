import { HabitFrequency } from '@/types';

export function expectedHabitOccurrences(frequency: HabitFrequency, dayCount: number): number {
  if (dayCount <= 0) return 0;
  if (frequency === 'daily') return dayCount;
  if (frequency === 'weekly') return Math.ceil(dayCount / 7);
  return Math.ceil(dayCount / 30);
}
