import { dayOfYear } from './dates';

const DAILY_MESSAGES: string[] = [
  'Small consistent actions build a life you are proud to wake up to.',
  'Protect your focus today. Three finished priorities beat ten half-started ones.',
  'Discipline is choosing what you want most over what feels easiest right now.',
  'Track the truth, not perfection. Every honest record makes tomorrow clearer.',
  'Financial peace begins with knowing where every shilling and dollar goes.',
  'Your habits quietly vote for the person you are becoming.',
  'Rest when you need to, reflect when you finish, begin again with clarity.',
  'Energy follows structure. Simplify your day so your best work can breathe.',
  'Progress compounds when you keep showing up on ordinary days.',
  'A calm mind makes sharper decisions. Pause, write the options, then choose.',
  'Do not confuse a missed moment with a failed direction. Reset gently.',
  'Take ownership of your mornings and the rest of the day follows.',
  'Spend intentionally, save consistently, and keep your future self in mind.',
  'Writing down what you learned turns yesterday into real wisdom.',
  'Consistency outperforms intensity over every long horizon.',
  'Clear plans reduce stress. Start with the hardest meaningful step first.',
  'Measure growth against who you were last month, not anyone else.',
  'Order in your routine creates freedom in your thoughts.',
  'Be patient with big goals and strict with daily fundamentals.',
  'Every completed task is a promise kept to yourself.',
  'Simplicity scales. Keep only the commitments that actually matter.',
  'Reflection is the bridge between experience and mastery.',
  'Treat your time and money like resources worth defending.',
  'Steady effort in silence produces results that speak clearly.',
  'When the path feels heavy, shrink the next step until it is unmistakable.',
  'Build systems that still work on low-motivation days.',
  'Clarity beats urgency. Know why a task matters before rushing into it.',
  'Honest numbers remove anxiety. Look clearly, adjust wisely.',
  'Show up for your future today—even twenty focused minutes matter.',
  'End each day with gratitude, honesty, and one clear improvement.',
  'Self-respect grows every time you do what you said you would do.',
];

export function getDailyMotivationalMessage(date: Date = new Date()): string {
  const index = dayOfYear(date) % DAILY_MESSAGES.length;
  return DAILY_MESSAGES[index];
}
