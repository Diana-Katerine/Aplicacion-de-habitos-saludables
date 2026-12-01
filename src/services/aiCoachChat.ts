import {
  AiHabitSuggestion,
  Category,
  DailyFocus,
  HabitWithTodayLog,
  User,
} from '../types';
import { getAiRequestHeaders } from './aiConfig';
import { getGreetingFirstName, getTimeOfDayPeriod } from './greeting';

export interface AiCoachChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  suggestedHabit?: Omit<AiHabitSuggestion, 'id' | 'whyItFits' | 'popularityTag'> | null;
  source?: 'gemini' | 'local-smart';
  timestamp: string;
}

export interface AiStatusResponse {
  connected: boolean;
  mode: 'gemini' | 'local-smart';
  hasGeminiKey: boolean;
  model: string;
}

export async function fetchAiStatus(): Promise<AiStatusResponse> {
  const headers = getAiRequestHeaders();
  const res = await fetch('/api/coach/status', { headers });
  if (!res.ok) {
    return { connected: true, mode: 'local-smart', hasGeminiKey: false, model: 'local' };
  }
  return (await res.json()) as AiStatusResponse;
}

export async function sendAiCoachMessage(params: {
  message: string;
  user: User;
  todayHabits: HabitWithTodayLog[];
  dailyFocus: DailyFocus | null;
  categories: Category[];
  history: AiCoachChatMessage[];
}): Promise<{
  reply: string;
  suggestedHabit?: Omit<AiHabitSuggestion, 'id' | 'whyItFits' | 'popularityTag'> | null;
  source: 'gemini' | 'local-smart';
  generatedAt: string;
}> {
  const { message, user, todayHabits, dailyFocus, categories, history } = params;

  const completedToday = todayHabits.filter((h) => h.todayLog?.isCompleted).length;
  const totalToday = todayHabits.length;
  const topStreak = todayHabits.reduce((max, h) => Math.max(max, h.currentStreak), 0);

  const past7 = todayHabits.reduce(
    (acc, h) => {
      h.past7Days.forEach((d) => {
        if (d.isScheduled) {
          acc.scheduled += 1;
          if (d.isCompleted) acc.completed += 1;
        }
      });
      return acc;
    },
    { scheduled: 0, completed: 0 }
  );
  const weeklyRate = past7.scheduled > 0 ? Math.round((past7.completed / past7.scheduled) * 100) : 0;

  const res = await fetch('/api/coach/chat', {
    method: 'POST',
    headers: getAiRequestHeaders(),
    body: JSON.stringify({
      message,
      userName: getGreetingFirstName(user.fullName, user.email),
      timeOfDay: getTimeOfDayPeriod(user.timezone),
      dailyFocus: dailyFocus?.intent || undefined,
      completedToday,
      totalToday,
      topStreak,
      weeklyRate,
      habits: todayHabits.map((h) => ({
        id: h.id,
        title: h.title,
        categoryName: h.category?.name,
        currentStreak: h.currentStreak,
        isCompletedToday: Boolean(h.todayLog?.isCompleted),
        targetValue: h.targetValue,
        unitLabel: h.unitLabel,
      })),
      categories: categories.map((c) => ({ id: c.id, name: c.name })),
      history: history.slice(-6).map((m) => ({ role: m.role, content: m.content })),
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || 'No se pudo contactar al Coach IA.');
  }
  return data;
}
