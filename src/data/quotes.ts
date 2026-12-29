export interface DailyQuote {
  text: string;
  author: string;
}

export const DAILY_QUOTES: DailyQuote[] = [
  { text: 'Small daily commits compound into extraordinary open-source careers.', author: 'Sinchana’s Space' },
  { text: 'Done with curiosity beats waiting for perfection.', author: 'Open Source Wisdom' },
  { text: 'You do not have to know the whole codebase to fix one real problem.', author: 'GSoC Mantra' },
  { text: 'Discipline is choosing your future self over today’s scrolling.', author: 'Daily Focus' },
  { text: 'Consistency builds confidence louder than talent ever could.', author: 'Quiet Momentum' },
  { text: 'Rest is part of the split. Strong minds and bodies grow on recovery days.', author: 'Balanced Strength' },
  { text: 'Ask the question on the mailing list. Every maintainer was a beginner once.', author: 'Community Note' },
  { text: 'Focus on the next pull request, not the entire roadmap at once.', author: 'One Step Forward' },
  { text: 'Write code you can explain calmly to your future self.', author: 'Clean Craft' },
  { text: 'Your ideas belong in the room—and in the commit history.', author: '2027 Energy' },
  { text: 'Energy follows hydration, sleep, sunlight, and finished tasks.', author: 'Daily Reset' },
  { text: 'Clear notes turn messy bugs into solvable puzzles.', author: 'Engineer’s Habit' },
  { text: 'Progress feels slow in the moment and unmistakable in hindsight.', author: 'Keep Building' },
  { text: 'Build quietly, ship kindly, stay fiercely curious.', author: 'Creative Code' },
  { text: 'Every good proposal starts as one honest problem statement.', author: 'GSoC 2027' },
  { text: 'Protect your deep-work mornings like they are sacred appointments.', author: 'Focus Ritual' },
  { text: 'Show up even on low-energy days—half a session still keeps the streak alive.', author: 'Real Consistency' },
  { text: 'Make 2027 the year you stop doubting and start shipping.', author: 'Sinchana’s Space' },
];

export const pickRandomQuote = (excludeIndex?: number): { index: number; quote: DailyQuote } => {
  if (DAILY_QUOTES.length <= 1) return { index: 0, quote: DAILY_QUOTES[0] };
  let idx = Math.floor(Math.random() * DAILY_QUOTES.length);
  if (excludeIndex !== undefined && idx === excludeIndex) {
    idx = (idx + 1) % DAILY_QUOTES.length;
  }
  return { index: idx, quote: DAILY_QUOTES[idx] };
};
