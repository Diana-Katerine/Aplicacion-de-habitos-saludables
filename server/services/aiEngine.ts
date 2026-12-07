import { GoogleGenAI, Type } from '@google/genai';

export interface WeekdayHistoryInput {
  dayLabel: string;
  dayOfWeek: number;
  baselineRate: number;
  completedCount: number;
  scheduledCount: number;
}

export interface HabitSummaryInput {
  id: string;
  title: string;
  categoryName: string;
  currentReminderTime?: string;
  scheduledDaysCount: number;
  completionRate30d: number;
  currentStreak: number;
  bestStreak: number;
}

export interface ForecastRequestBody {
  timezone?: string;
  weekdayHistory?: WeekdayHistoryInput[];
  habits?: HabitSummaryInput[];
}

export interface EncouragementRequestBody {
  trigger?: 'daily_brief' | 'habit_completed' | 'journal_saved' | 'manual_boost';
  userName?: string;
  timeOfDay?: 'morning' | 'afternoon' | 'evening';
  completedToday?: number;
  totalToday?: number;
  topStreak?: number;
  weeklyRate?: number;
  habitTitle?: string;
  habitStreak?: number;
  energyLevel?: number;
  moodTag?: string;
  dailyFocus?: string;
  pendingHabitTitle?: string;
  requestSeed?: number;
}

export interface CategoryInterestInput {
  id: number;
  name: string;
  habitCount: number;
  activeStreaksSum: number;
  recentCompletions: number;
  existingTitles?: string[];
}

export interface HabitSuggestionsRequestBody {
  userName?: string;
  categories?: CategoryInterestInput[];
  selectedCategoryIds?: number[];
  existingHabitTitles?: string[];
  interestNote?: string;
  requestSeed?: number;
}

export interface CoachChatHistoryItem {
  role: 'user' | 'assistant';
  content: string;
}

export interface CoachChatRequestBody {
  message?: string;
  userName?: string;
  timeOfDay?: 'morning' | 'afternoon' | 'evening';
  dailyFocus?: string;
  completedToday?: number;
  totalToday?: number;
  topStreak?: number;
  weeklyRate?: number;
  habits?: Array<{
    id: string;
    title: string;
    categoryName?: string;
    currentStreak: number;
    isCompletedToday?: boolean;
    targetValue?: number;
    unitLabel?: string;
  }>;
  categories?: Array<{ id: number; name: string }>;
  history?: CoachChatHistoryItem[];
}

const DEFAULT_GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

export function isValidConfiguredApiKey(rawKey?: string | null): rawKey is string {
  if (!rawKey || typeof rawKey !== 'string') return false;
  const trimmed = rawKey.trim();
  if (!trimmed) return false;
  const placeholders = new Set(['MY_GEMINI_API_KEY', 'YOUR_GEMINI_API_KEY', 'REPLACE_ME', 'undefined', 'null']);
  if (placeholders.has(trimmed)) return false;
  return trimmed.length >= 16;
}

export function resolveGeminiApiKey(headerKey?: string | string[]): string | null {
  const candidate = Array.isArray(headerKey) ? headerKey[0] : headerKey;
  if (isValidConfiguredApiKey(candidate)) {
    return candidate.trim();
  }
  if (isValidConfiguredApiKey(process.env.GEMINI_API_KEY)) {
    return process.env.GEMINI_API_KEY.trim();
  }
  return null;
}

function createGeminiClient(apiKey: string): GoogleGenAI {
  return new GoogleGenAI({ apiKey });
}

function normalizeTime(t?: string, defaultTime = '08:30'): string {
  const match = /(\d{1,2}):(\d{2})/.exec(t || '');
  if (!match) return defaultTime;
  const hh = Math.max(0, Math.min(23, Number(match[1]))).toString().padStart(2, '0');
  const mm = Math.max(0, Math.min(59, Number(match[2]))).toString().padStart(2, '0');
  return `${hh}:${mm}`;
}

function clampPct(n: number): number {
  return Math.max(0, Math.min(100, Math.round(Number(n) || 0)));
}

// ============================================================================
// 1. PRONÓSTICO DE IMPULSO SEMANAL (FORECAST)
// ============================================================================

function buildFallbackForecast(
  weekdayHistory: WeekdayHistoryInput[],
  habits: HabitSummaryInput[]
) {
  const sortedByRate = [...weekdayHistory].sort((a, b) => b.baselineRate - a.baselineRate);
  const peakDays = new Set(sortedByRate.slice(0, 2).map((d) => d.dayOfWeek));
  const lowestDay = sortedByRate[sortedByRate.length - 1]?.dayOfWeek;

  const avgRate =
    weekdayHistory.reduce((acc, d) => acc + (Number(d.baselineRate) || 0), 0) /
    Math.max(1, weekdayHistory.length);

  const weeklyForecast = weekdayHistory.map((d) => {
    const base = clampPct(d.baselineRate);
    let zoneType: 'peak' | 'steady' | 'risk' = 'steady';
    let momentumZone = 'Zona Estable';
    let optimalWindow = '08:00-10:00';
    let focusTip = 'Mantén el hábito ancla en tu horario habitual para proteger el ritmo.';
    let lift = 7;

    if (peakDays.has(d.dayOfWeek) || base >= 75) {
      zoneType = 'peak';
      momentumZone = 'Zona de Máximo Impulso';
      optimalWindow = '07:30-09:30';
      focusTip = 'Aprovecha tu pico de energía matutina para completar los hábitos más exigentes primero.';
      lift = 9;
    } else if (d.dayOfWeek === lowestDay || base < 50) {
      zoneType = 'risk';
      momentumZone = 'Zona de Recuperación';
      optimalWindow = '17:30-19:00';
      focusTip = 'Reduce la fricción hoy: haz al menos la versión mínima de 2 minutos para no romper la racha.';
      lift = 14;
    }

    const predictedScore = clampPct(Math.max(base, Math.min(98, base + lift)));

    return {
      dayLabel: d.dayLabel,
      dayOfWeek: d.dayOfWeek,
      predictedScore,
      baselineRate: base,
      zoneType,
      momentumZone,
      optimalWindow,
      focusTip,
    };
  });

  const habitTimeRecommendations = habits.slice(0, 4).map((h, idx) => {
    const catLower = (h.categoryName || '').toLowerCase();
    let suggested = '08:00';
    let rationale = 'Las mañanas tempranas reducen la fatiga de decisión y elevan la constancia.';

    if (catLower.includes('sueño') || catLower.includes('descanso') || catLower.includes('lectura')) {
      suggested = '21:15';
      rationale = 'Programarlo como ritual nocturno facilita la desconexión y prepara el descanso.';
    } else if (catLower.includes('hidrat')) {
      suggested = '09:00';
      rationale = 'Anclar el recordatorio al iniciar la jornada acelera el cumplimiento del resto del día.';
    } else if (catLower.includes('ejerc') || catLower.includes('salud') || catLower.includes('físic')) {
      suggested = idx % 2 === 0 ? '07:30' : '18:00';
      rationale = 'Horario ideal de activación física sin interferir con bloques de estudio o trabajo.';
    } else if (catLower.includes('nutri')) {
      suggested = '12:30';
      rationale = 'Coincide con la ventana del almuerzo para recordar porciones saludables a tiempo.';
    }

    const liftPercent = h.completionRate30d < 60 ? 18 : h.completionRate30d < 85 ? 11 : 6;

    return {
      habitId: h.id,
      habitTitle: h.title,
      currentReminderTime: h.currentReminderTime || 'Sin definir',
      suggestedOptimalTime: suggested,
      expectedLiftPercent: liftPercent,
      rationale,
    };
  });

  const bestDayLabel = sortedByRate[0]?.dayLabel || 'Lunes';
  const weakestDayLabel = sortedByRate[sortedByRate.length - 1]?.dayLabel || 'Domingo';

  return {
    headline:
      avgRate >= 70
        ? `Ritmo sólido (${Math.round(avgRate)}% promedio). Tu mejor ventana está los ${bestDayLabel} por la mañana; refuerza los ${weakestDayLabel}.`
        : `Oportunidad de impulso en tus mañanas (07:30 - 09:30). Ajustar recordatorios en los días ${weakestDayLabel} puede subir tu adherencia semanal.`,
    peakMomentumWindow: '07:30 - 09:30',
    secondaryMomentumWindow: '17:30 - 19:00',
    weeklyForecast,
    habitTimeRecommendations,
    generatedAt: new Date().toISOString(),
    source: 'local-smart' as const,
  };
}

export async function generateMomentumForecast(
  body: ForecastRequestBody,
  headerKey?: string | string[]
) {
  const weekdayHistory = Array.isArray(body.weekdayHistory) ? body.weekdayHistory : [];
  const habits = Array.isArray(body.habits) ? body.habits : [];
  const timezone = typeof body.timezone === 'string' && body.timezone ? body.timezone : 'UTC';

  const apiKey = resolveGeminiApiKey(headerKey);
  if (!apiKey) {
    return buildFallbackForecast(weekdayHistory, habits);
  }

  try {
    const ai = createGeminiClient(apiKey);
    const promptPayload = {
      timezone,
      weekdayHistory,
      habits: habits.slice(0, 12),
    };

    const response = await ai.models.generateContent({
      model: DEFAULT_GEMINI_MODEL,
      contents: `Analiza estos datos históricos de cumplimiento de hábitos y genera el pronóstico semanal de zonas de impulso y recomendaciones de horarios óptimos:\n${JSON.stringify(promptPayload)}`,
      config: {
        systemInstruction:
          'Eres un analista de cronobiología conductual y adherencia a hábitos para la app "Impulso Diario". ' +
          'Responde siempre en español natural, directo y accionable. ' +
          'Devuelve exactamente 7 elementos en weeklyForecast ordenados de lunes a domingo (dayOfWeek 1 al 7). ' +
          'Conserva el baselineRate numérico recibido para cada día (0-100) y calcula un predictedScore realista (0-100). ' +
          'Clasifica cada día con zoneType: "peak", "steady", o "risk". ' +
          'Usa formato 24h "HH:MM-HH:MM" para optimalWindow y "HH:MM" para suggestedOptimalTime. ' +
          'En habitTimeRecommendations incluye hasta 4 hábitos usando exactamente su habitId original.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            headline: { type: Type.STRING },
            peakMomentumWindow: { type: Type.STRING },
            secondaryMomentumWindow: { type: Type.STRING },
            weeklyForecast: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  dayLabel: { type: Type.STRING },
                  dayOfWeek: { type: Type.INTEGER },
                  predictedScore: { type: Type.INTEGER },
                  baselineRate: { type: Type.INTEGER },
                  zoneType: { type: Type.STRING },
                  momentumZone: { type: Type.STRING },
                  optimalWindow: { type: Type.STRING },
                  focusTip: { type: Type.STRING },
                },
                required: [
                  'dayLabel',
                  'dayOfWeek',
                  'predictedScore',
                  'baselineRate',
                  'zoneType',
                  'momentumZone',
                  'optimalWindow',
                  'focusTip',
                ],
              },
            },
            habitTimeRecommendations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  habitId: { type: Type.STRING },
                  habitTitle: { type: Type.STRING },
                  currentReminderTime: { type: Type.STRING },
                  suggestedOptimalTime: { type: Type.STRING },
                  expectedLiftPercent: { type: Type.INTEGER },
                  rationale: { type: Type.STRING },
                },
                required: [
                  'habitId',
                  'habitTitle',
                  'currentReminderTime',
                  'suggestedOptimalTime',
                  'expectedLiftPercent',
                  'rationale',
                ],
              },
            },
          },
          required: [
            'headline',
            'peakMomentumWindow',
            'secondaryMomentumWindow',
            'weeklyForecast',
            'habitTimeRecommendations',
          ],
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      return buildFallbackForecast(weekdayHistory, habits);
    }

    const parsed = JSON.parse(rawText);
    const validHabitIds = new Set(habits.map((h) => h.id));
    const habitTitleById = new Map(habits.map((h) => [h.id, h.title]));

    const normalizedForecast = weekdayHistory.map((baseDay, idx) => {
      const aiDay =
        parsed.weeklyForecast?.find((d: any) => d.dayOfWeek === baseDay.dayOfWeek) ||
        parsed.weeklyForecast?.[idx];
      const z = aiDay?.zoneType;
      const zoneType: 'peak' | 'steady' | 'risk' =
        z === 'peak' || z === 'risk' ? z : 'steady';

      return {
        dayLabel: baseDay.dayLabel,
        dayOfWeek: baseDay.dayOfWeek,
        predictedScore: clampPct(aiDay?.predictedScore ?? baseDay.baselineRate),
        baselineRate: clampPct(baseDay.baselineRate),
        zoneType,
        momentumZone: aiDay?.momentumZone || 'Zona Estable',
        optimalWindow: aiDay?.optimalWindow || '08:00-10:00',
        focusTip: aiDay?.focusTip || 'Mantén tu bloque habitual de ejecución sin distracciones.',
      };
    });

    const normalizedRecs = (parsed.habitTimeRecommendations || [])
      .filter((rec: any) => validHabitIds.has(rec.habitId))
      .slice(0, 5)
      .map((rec: any) => ({
        habitId: rec.habitId,
        habitTitle: habitTitleById.get(rec.habitId) || rec.habitTitle,
        currentReminderTime: rec.currentReminderTime || 'Sin definir',
        suggestedOptimalTime: normalizeTime(rec.suggestedOptimalTime),
        expectedLiftPercent: Math.max(2, Math.min(40, Math.round(Number(rec.expectedLiftPercent) || 8))),
        rationale: rec.rationale,
      }));

    return {
      headline: parsed.headline,
      peakMomentumWindow: parsed.peakMomentumWindow || '07:30 - 09:30',
      secondaryMomentumWindow: parsed.secondaryMomentumWindow || '17:30 - 19:00',
      weeklyForecast: normalizedForecast,
      habitTimeRecommendations: normalizedRecs,
      generatedAt: new Date().toISOString(),
      source: 'gemini' as const,
    };
  } catch (err) {
    console.warn('Gemini forecast fallback activado:', err instanceof Error ? err.message : err);
    return buildFallbackForecast(weekdayHistory, habits);
  }
}

// ============================================================================
// 2. MENSAJES DE ÁNIMO Y ACOMPAÑAMIENTO DIARIO (ENCOURAGEMENT)
// ============================================================================

function buildFallbackEncouragement(body: EncouragementRequestBody) {
  const trigger = body.trigger || 'daily_brief';
  const userName =
    typeof body.userName === 'string' && body.userName.trim() ? body.userName.trim() : 'amigo';
  const timeOfDay = body.timeOfDay || 'morning';
  const completedToday = Math.max(0, Number(body.completedToday) || 0);
  const totalToday = Math.max(0, Number(body.totalToday) || 0);
  const topStreak = Math.max(0, Number(body.topStreak) || 0);
  const weeklyRate = Math.max(0, Math.min(100, Number(body.weeklyRate) || 0));
  const seed = Number(body.requestSeed) || Date.now();

  const saludo =
    timeOfDay === 'morning'
      ? 'Buenos días'
      : timeOfDay === 'afternoon'
      ? 'Buenas tardes'
      : 'Buenas noches';

  // Caso 1: Energía baja o día estresante en bitácora
  if (
    trigger === 'journal_saved' &&
    ((typeof body.energyLevel === 'number' && body.energyLevel <= 2) ||
      body.moodTag === 'tired' ||
      body.moodTag === 'stressed')
  ) {
    return {
      headline: `Cuidar tu ritmo vale el doble`,
      message: `${userName}, sostener tus hábitos en días de baja energía demuestra una disciplina real. No te exijas perfección hoy; prioriza tu bienestar.`,
      microAction: body.pendingHabitTitle
        ? `Haz una versión breve de 2 min de "${body.pendingHabitTitle}" y descansa.`
        : 'Toma un vaso de agua y date un respiro consciente de 3 minutos.',
      tone: 'resilience' as const,
      trigger,
      generatedAt: new Date().toISOString(),
      source: 'local-smart' as const,
    };
  }

  // Caso 2: Todos los hábitos del día completados
  if (totalToday > 0 && completedToday >= totalToday) {
    return {
      headline: `¡Jornada perfecta, ${userName}!`,
      message: `Completaste los ${totalToday} hábitos de hoy${topStreak > 1 ? ` y proteges una racha de ${topStreak} días` : ''}. Esa constancia diaria construye resultados duraderos.`,
      microAction: 'Anota brevemente cómo te sientes hoy o prepara tu intención para mañana.',
      tone: 'celebration' as const,
      trigger,
      generatedAt: new Date().toISOString(),
      source: 'local-smart' as const,
    };
  }

  // Caso 3: Hábito recién completado
  if (trigger === 'habit_completed' && body.habitTitle) {
    return {
      headline: `¡Bien hecho con ${body.habitTitle.slice(0, 22)}!`,
      message: `Excelente avance, ${userName}. Ya llevas ${completedToday} de ${totalToday || 1} hábitos hoy${body.habitStreak && body.habitStreak > 1 ? ` (${body.habitStreak} días seguidos)` : ''}.`,
      microAction: body.pendingHabitTitle
        ? `Cuando estés listo, da el siguiente paso con "${body.pendingHabitTitle}".`
        : 'Disfruta la sensación de avance y mantén el impulso.',
      tone: 'celebration' as const,
      trigger,
      generatedAt: new Date().toISOString(),
      source: 'local-smart' as const,
    };
  }

  // Caso 4: Variaciones rotativas según progreso diario y hora
  const variants = [
    {
      headline: `${saludo}, ${userName}`,
      message:
        completedToday > 0
          ? `Ya completaste ${completedToday} de ${totalToday} metas hoy (${weeklyRate}% semanal). Un hábito a la vez es suficiente para ganar el día.`
          : `Un nuevo bloque para avanzar con calma${body.dailyFocus ? ` en "${body.dailyFocus.slice(0, 42)}"` : ''}. La constancia nace de empezar en pequeño.`,
      microAction: body.pendingHabitTitle
        ? `Dedica solo 5 minutos ahora a "${body.pendingHabitTitle}".`
        : 'Elige tu hábito más corto y márcalo para activar el impulso.',
      tone: 'momentum' as const,
    },
    {
      headline: `Tu constancia suma cada día`,
      message:
        topStreak >= 3
          ? `${userName}, tu mejor racha ya alcanza ${topStreak} días consecutivos. Proteger ese ritmo hoy te mantendrá en zona de éxito.`
          : `${saludo}, ${userName}. Cada pequeño check-in entrena tu enfoque y reduce la fricción de mañana.`,
      microAction: body.pendingHabitTitle
        ? `Deja listo todo para completar "${body.pendingHabitTitle}" sin distracciones.`
        : 'Toma un vaso de agua y revisa tus prioridades del día.',
      tone: 'calm' as const,
    },
    {
      headline: `Enfoque claro, paso firme`,
      message: `${saludo}, ${userName}. Llevas un ${weeklyRate}% de adherencia esta semana. Hoy tienes ${Math.max(0, totalToday - completedToday)} actividades pendientes por conquistar.`,
      microAction: body.pendingHabitTitle
        ? `Completa "${body.pendingHabitTitle}" antes de tu próximo descanso.`
        : 'Activa el Modo Enfoque Ambiental en cualquiera de tus hábitos.',
      tone: 'momentum' as const,
    },
  ];

  const chosen = variants[Math.abs(seed) % variants.length];
  return {
    ...chosen,
    trigger,
    generatedAt: new Date().toISOString(),
    source: 'local-smart' as const,
  };
}

export async function generateEncouragement(
  body: EncouragementRequestBody,
  headerKey?: string | string[]
) {
  const trigger = body.trigger || 'daily_brief';
  const userName =
    typeof body.userName === 'string' && body.userName.trim() ? body.userName.trim() : 'amigo';

  const apiKey = resolveGeminiApiKey(headerKey);
  if (!apiKey) {
    return buildFallbackEncouragement(body);
  }

  try {
    const ai = createGeminiClient(apiKey);
    const contextPayload = {
      trigger,
      userName,
      timeOfDay: body.timeOfDay || 'morning',
      completedToday: Math.max(0, Number(body.completedToday) || 0),
      totalToday: Math.max(0, Number(body.totalToday) || 0),
      topStreak: Math.max(0, Number(body.topStreak) || 0),
      weeklyRate: Math.max(0, Math.min(100, Number(body.weeklyRate) || 0)),
      habitTitle: body.habitTitle || null,
      habitStreak: typeof body.habitStreak === 'number' ? body.habitStreak : null,
      energyLevel: typeof body.energyLevel === 'number' ? body.energyLevel : null,
      moodTag: body.moodTag || null,
      dailyFocus: body.dailyFocus || null,
      pendingHabitTitle: body.pendingHabitTitle || null,
      variationSeed: body.requestSeed || Date.now(),
    };

    const response = await ai.models.generateContent({
      model: DEFAULT_GEMINI_MODEL,
      contents: `Genera un mensaje breve, humano y personalizado de ánimo y acompañamiento para este usuario:\n${JSON.stringify(contextPayload)}`,
      config: {
        systemInstruction:
          'Eres el guía cercano y empático de hábitos de "Impulso diario". ' +
          'Tu rol es dar mensajes de ánimo auténticos en español, sin clichés vacíos. ' +
          'Dirígete al usuario por su nombre (userName) de forma natural. ' +
          'Reglas de longitud estrictas: headline de 3 a 6 palabras; message de 1 a 2 frases breves (máximo 185 caracteres); microAction de 1 frase corta (máximo 95 caracteres). ' +
          'El campo tone debe ser uno de: "celebration", "momentum", "resilience", "calm".',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            headline: { type: Type.STRING },
            message: { type: Type.STRING },
            microAction: { type: Type.STRING },
            tone: { type: Type.STRING },
          },
          required: ['headline', 'message', 'microAction', 'tone'],
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      return buildFallbackEncouragement(body);
    }

    const parsed = JSON.parse(rawText);
    const validTones = new Set(['celebration', 'momentum', 'resilience', 'calm']);
    const normalizedTone = parsed.tone && validTones.has(parsed.tone) ? parsed.tone : 'momentum';

    return {
      headline: (parsed.headline || `Sigue adelante, ${userName}`).trim(),
      message: (parsed.message || 'Cada pequeño paso cuenta para construir tu mejor rutina.').trim(),
      microAction: (parsed.microAction || 'Elige un solo hábito breve para mantener el ritmo hoy.').trim(),
      tone: normalizedTone,
      trigger,
      generatedAt: new Date().toISOString(),
      source: 'gemini' as const,
    };
  } catch (err) {
    console.warn('Gemini encouragement fallback activado:', err instanceof Error ? err.message : err);
    return buildFallbackEncouragement(body);
  }
}

// ============================================================================
// 3. SUGERENCIAS PERSONALIZADAS DE HÁBITOS (SUGGESTIONS)
// ============================================================================

interface CuratedSuggestionSeed {
  keywords: string[];
  title: string;
  description: string;
  whyItFits: string;
  targetValue: number;
  unitLabel: string;
  scheduledDays: number[];
  recommendedTimeOfDay: 'morning' | 'afternoon' | 'evening' | 'anytime';
  reminderTime: string;
  popularityTag: string;
}

const CURATED_SUGGESTIONS_BANK: CuratedSuggestionSeed[] = [
  {
    keywords: ['hidrat', 'agua', 'salud'],
    title: 'Vaso de agua al despertar',
    description: 'Beber 300 ml de agua natural antes del primer café para rehidratar el cuerpo.',
    whyItFits: 'Activa tu metabolismo matutino en menos de 1 minuto sin esfuerzo.',
    targetValue: 1,
    unitLabel: 'vaso',
    scheduledDays: [1, 2, 3, 4, 5, 6, 7],
    recommendedTimeOfDay: 'morning',
    reminderTime: '07:15',
    popularityTag: 'Top en Mañanas',
  },
  {
    keywords: ['ejerc', 'físic', 'salud', 'energía'],
    title: 'Estiramiento activo de 7 minutos',
    description: 'Movilidad de cuello, espalda y cadera para liberar tensión postural.',
    whyItFits: 'Ideal para recargar energía en la tarde sin equipamiento.',
    targetValue: 7,
    unitLabel: 'minutos',
    scheduledDays: [1, 2, 3, 4, 5],
    recommendedTimeOfDay: 'afternoon',
    reminderTime: '15:30',
    popularityTag: 'Tendencia · 7 min',
  },
  {
    keywords: ['mente', 'foco', 'bienestar', 'enfoque', 'estrés'],
    title: 'Respiración fisiológica 4-7-8',
    description: 'Tres ciclos lentos de respiración profunda para calmar el sistema nervioso.',
    whyItFits: 'Reduce el estrés inmediato y mejora tu claridad mental antes de estudiar o trabajar.',
    targetValue: 3,
    unitLabel: 'ciclos',
    scheduledDays: [1, 2, 3, 4, 5, 6, 7],
    recommendedTimeOfDay: 'anytime',
    reminderTime: '11:00',
    popularityTag: 'Top en Calma',
  },
  {
    keywords: ['nutri', 'aliment', 'salud', 'energía'],
    title: 'Snack natural de fruta y nueces',
    description: 'Elegir fruta fresca o frutos secos en lugar de ultraprocesados a media tarde.',
    whyItFits: 'Estabiliza tu glucosa y evita el bajón de energía vespertino.',
    targetValue: 1,
    unitLabel: 'porción',
    scheduledDays: [1, 2, 3, 4, 5],
    recommendedTimeOfDay: 'afternoon',
    reminderTime: '16:00',
    popularityTag: 'Energía estable',
  },
  {
    keywords: ['sueño', 'calma', 'descans', 'noche'],
    title: 'Atenuar luces y pantallas 30 min antes',
    description: 'Activar filtro cálido o dejar el móvil cargando fuera de la cama.',
    whyItFits: 'Favorece la melatonina natural para un descanso profundo y reparador.',
    targetValue: 30,
    unitLabel: 'minutos',
    scheduledDays: [1, 2, 3, 4, 5, 6, 7],
    recommendedTimeOfDay: 'evening',
    reminderTime: '21:30',
    popularityTag: 'Top en Descanso',
  },
  {
    keywords: ['aprend', 'estudi', 'lectura', 'foco'],
    title: 'Bloque Pomodoro de estudio profundo',
    description: '25 minutos de lectura o práctica enfocada con el móvil en silencio.',
    whyItFits: 'Multiplica la retención sin fatiga mental gracias a pausas cortas.',
    targetValue: 25,
    unitLabel: 'minutos',
    scheduledDays: [1, 2, 3, 4, 5],
    recommendedTimeOfDay: 'morning',
    reminderTime: '09:30',
    popularityTag: 'Top en Estudio',
  },
  {
    keywords: ['product', 'foco', 'enfoque', 'trabajo'],
    title: 'Revisión nocturna de 3 prioridades',
    description: 'Anotar en papel las 3 tareas clave del día siguiente antes de cerrar jornada.',
    whyItFits: 'Elimina la ansiedad mental y te permite arrancar la mañana con dirección clara.',
    targetValue: 1,
    unitLabel: 'vez',
    scheduledDays: [1, 2, 3, 4, 5],
    recommendedTimeOfDay: 'evening',
    reminderTime: '20:00',
    popularityTag: 'Alta Adherencia',
  },
  {
    keywords: ['ejerc', 'caminar', 'salud', 'energía'],
    title: 'Caminata ligera post-almuerzo',
    description: 'Caminar 10 minutos a paso suave después de comer para activar la digestión.',
    whyItFits: 'Evita la pesadez de la tarde y suma pasos diarios casi sin darte cuenta.',
    targetValue: 10,
    unitLabel: 'minutos',
    scheduledDays: [1, 2, 3, 4, 5, 6, 7],
    recommendedTimeOfDay: 'afternoon',
    reminderTime: '13:45',
    popularityTag: 'Micro-hábito · 10 min',
  },
  {
    keywords: ['aprend', 'lectura', 'mente'],
    title: 'Resumen en 3 ideas clave',
    description: 'Escribir tres líneas sobre lo más útil que aprendiste o leíste hoy.',
    whyItFits: 'Consolida la memoria a largo plazo en menos de 3 minutos diarios.',
    targetValue: 1,
    unitLabel: 'nota',
    scheduledDays: [1, 2, 3, 4, 5, 6, 7],
    recommendedTimeOfDay: 'evening',
    reminderTime: '20:30',
    popularityTag: 'Aprendizaje activo',
  },
];

function buildFallbackHabitSuggestions(
  effectiveCategories: CategoryInterestInput[],
  existingLowerSet: Set<string>,
  interestNote: string,
  seed: number
) {
  const noteLower = interestNote.toLowerCase();
  const catNamesLower = effectiveCategories.map((c) => c.name.toLowerCase());
  const orderedBank = [...CURATED_SUGGESTIONS_BANK].sort((a, b) => {
    const aCatMatch = catNamesLower.some((cn) =>
      a.keywords.some((k) => cn.includes(k) || k.includes(cn.slice(0, 4)))
    )
      ? 1
      : 0;
    const bCatMatch = catNamesLower.some((cn) =>
      b.keywords.some((k) => cn.includes(k) || k.includes(cn.slice(0, 4)))
    )
      ? 1
      : 0;
    const aNoteMatch = noteLower && a.keywords.some((k) => noteLower.includes(k)) ? 1 : 0;
    const bNoteMatch = noteLower && b.keywords.some((k) => noteLower.includes(k)) ? 1 : 0;
    const aScore = aCatMatch * 2 + aNoteMatch;
    const bScore = bCatMatch * 2 + bNoteMatch;
    if (aScore !== bScore) return bScore - aScore;
    return ((a.title.length + seed) % 7) - ((b.title.length + seed) % 7);
  });

  const picked: any[] = [];
  const seen = new Set(existingLowerSet);

  for (const item of orderedBank) {
    if (picked.length >= 5) break;
    if (seen.has(item.title.toLowerCase())) continue;

    // Emparejar con la mejor categoría disponible
    let matchedCat = effectiveCategories.find((cat) => {
      const catNameLower = cat.name.toLowerCase();
      return item.keywords.some((k) => catNameLower.includes(k) || k.includes(catNameLower.slice(0, 4)));
    });
    if (!matchedCat) {
      matchedCat = effectiveCategories[picked.length % effectiveCategories.length];
    }

    seen.add(item.title.toLowerCase());
    picked.push({
      id: `ai-sug-${Date.now()}-${picked.length}`,
      categoryId: matchedCat.id,
      categoryName: matchedCat.name,
      title: item.title,
      description: item.description,
      whyItFits: interestNote
        ? `Ajustado a "${interestNote}" dentro de ${matchedCat.name}.`
        : item.whyItFits,
      targetValue: item.targetValue,
      unitLabel: item.unitLabel,
      scheduledDays: item.scheduledDays,
      recommendedTimeOfDay: item.recommendedTimeOfDay,
      reminderTime: item.reminderTime,
      popularityTag: item.popularityTag,
    });
  }

  return {
    interestSummary: interestNote
      ? `Selección inteligente enfocada en "${interestNote}" y tus categorías activas.`
      : `Hábitos sostenibles adaptados a tus categorías (${effectiveCategories.slice(0, 3).map((c) => c.name).join(', ')}).`,
    suggestions: picked,
    generatedAt: new Date().toISOString(),
    source: 'local-smart' as const,
  };
}

export async function generateHabitSuggestions(
  body: HabitSuggestionsRequestBody,
  headerKey?: string | string[]
) {
  const rawCategories = Array.isArray(body.categories) ? body.categories : [];
  const selectedIdsSet = new Set(
    Array.isArray(body.selectedCategoryIds)
      ? body.selectedCategoryIds.map((id) => Number(id)).filter((id) => !Number.isNaN(id))
      : []
  );
  const targetCategories =
    selectedIdsSet.size > 0
      ? rawCategories.filter((c) => selectedIdsSet.has(c.id))
      : rawCategories;
  const effectiveCategories = targetCategories.length > 0 ? targetCategories : rawCategories;

  const existingHabitTitles = Array.isArray(body.existingHabitTitles)
    ? body.existingHabitTitles.filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
    : [];
  const existingLowerSet = new Set(existingHabitTitles.map((t) => t.trim().toLowerCase()));
  const interestNote =
    typeof body.interestNote === 'string' ? body.interestNote.trim().slice(0, 160) : '';
  const userName =
    typeof body.userName === 'string' && body.userName.trim() ? body.userName.trim() : 'usuario';
  const seed = Number(body.requestSeed) || Date.now();

  const apiKey = resolveGeminiApiKey(headerKey);
  if (!apiKey) {
    return buildFallbackHabitSuggestions(effectiveCategories, existingLowerSet, interestNote, seed);
  }

  try {
    const ai = createGeminiClient(apiKey);
    const payload = {
      userName,
      focusCategories: effectiveCategories.slice(0, 12),
      allExistingCategories: rawCategories.map((c) => ({ id: c.id, name: c.name })),
      existingHabitTitles: existingHabitTitles.slice(0, 30),
      userInterestNote: interestNote || null,
      variationSeed: seed,
    };

    const response = await ai.models.generateContent({
      model: DEFAULT_GEMINI_MODEL,
      contents: `Analiza las categorías existentes del usuario, sus hábitos actuales y su perfil de interés, y sugiere 5 hábitos nuevos y populares adaptados a él:\n${JSON.stringify(payload)}`,
      config: {
        systemInstruction:
          'Eres el curador de hábitos de la app "Impulso diario". ' +
          'Genera 5 hábitos populares, realistas y sostenibles en español adaptados a las categorías e intereses del usuario. ' +
          'Usa ÚNICAMENTE categoryId presentes en focusCategories y NO repitas títulos de existingHabitTitles.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            interestSummary: { type: Type.STRING },
            suggestions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  categoryId: { type: Type.INTEGER },
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  whyItFits: { type: Type.STRING },
                  targetValue: { type: Type.INTEGER },
                  unitLabel: { type: Type.STRING },
                  scheduledDays: { type: Type.ARRAY, items: { type: Type.INTEGER } },
                  recommendedTimeOfDay: { type: Type.STRING },
                  reminderTime: { type: Type.STRING },
                  popularityTag: { type: Type.STRING },
                },
                required: [
                  'categoryId',
                  'title',
                  'description',
                  'whyItFits',
                  'targetValue',
                  'unitLabel',
                  'scheduledDays',
                  'recommendedTimeOfDay',
                  'reminderTime',
                  'popularityTag',
                ],
              },
            },
          },
          required: ['interestSummary', 'suggestions'],
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      return buildFallbackHabitSuggestions(effectiveCategories, existingLowerSet, interestNote, seed);
    }

    const parsed = JSON.parse(rawText);
    const categoryById = new Map(effectiveCategories.map((c) => [c.id, c]));
    const fallbackCategory = effectiveCategories[0];
    const validTimes = new Set(['morning', 'afternoon', 'evening', 'anytime']);
    const seenTitles = new Set(existingLowerSet);

    const normalizedSuggestions = (parsed.suggestions || [])
      .map((item: any, idx: number) => {
        const title = (item.title || '').trim();
        if (!title) return null;
        const lowerTitle = title.toLowerCase();
        if (seenTitles.has(lowerTitle)) return null;
        seenTitles.add(lowerTitle);

        const matchedCategory =
          typeof item.categoryId === 'number' && categoryById.has(item.categoryId)
            ? categoryById.get(item.categoryId)!
            : fallbackCategory;

        const cleanDays = Array.isArray(item.scheduledDays)
          ? Array.from(
              new Set(
                item.scheduledDays
                  .map((d: any) => Number(d))
                  .filter((d: number) => Number.isInteger(d) && d >= 1 && d <= 7)
              )
            ).sort((a: any, b: any) => a - b)
          : [];

        const timeOfDay =
          item.recommendedTimeOfDay && validTimes.has(item.recommendedTimeOfDay)
            ? item.recommendedTimeOfDay
            : 'anytime';

        return {
          id: `ai-sug-${Date.now()}-${idx}`,
          categoryId: matchedCategory.id,
          categoryName: matchedCategory.name,
          title,
          description: (item.description || 'Hábito práctico para consolidar tu rutina diaria.').trim(),
          whyItFits: (item.whyItFits || `Complementa tu interés actual en ${matchedCategory.name}.`).trim(),
          targetValue: Math.max(1, Math.round(Number(item.targetValue) || 1)),
          unitLabel: (item.unitLabel || 'vez').trim(),
          scheduledDays: cleanDays.length > 0 ? cleanDays : [1, 2, 3, 4, 5, 6, 7],
          recommendedTimeOfDay: timeOfDay,
          reminderTime: normalizeTime(item.reminderTime, '09:00'),
          popularityTag: (item.popularityTag || 'Popular en comunidad').trim(),
        };
      })
      .filter((item: any) => item !== null)
      .slice(0, 6);

    if (normalizedSuggestions.length === 0) {
      return buildFallbackHabitSuggestions(effectiveCategories, existingLowerSet, interestNote, seed);
    }

    return {
      interestSummary: (
        parsed.interestSummary ||
        'Lista adaptada a tus categorías activas y al impulso de tus rachas actuales.'
      ).trim(),
      suggestions: normalizedSuggestions,
      generatedAt: new Date().toISOString(),
      source: 'gemini' as const,
    };
  } catch (err) {
    console.warn('Gemini suggestions fallback activado:', err instanceof Error ? err.message : err);
    return buildFallbackHabitSuggestions(effectiveCategories, existingLowerSet, interestNote, seed);
  }
}

// ============================================================================
// 4. ASISTENTE CONVERSACIONAL INTERACTIVO (COACH IA CHAT)
// ============================================================================

function buildFallbackCoachChatReply(body: CoachChatRequestBody) {
  const msg = (body.message || '').trim().toLowerCase();
  const userName = body.userName?.trim() || 'amigo';
  const habits = Array.isArray(body.habits) ? body.habits : [];
  const completedToday = body.completedToday ?? habits.filter((h) => h.isCompletedToday).length;
  const totalToday = body.totalToday ?? habits.length;
  const topStreak = body.topStreak ?? habits.reduce((m, h) => Math.max(m, h.currentStreak || 0), 0);
  const weeklyRate = body.weeklyRate ?? 0;
  const pendingHabits = habits.filter((h) => !h.isCompletedToday);
  const categories = Array.isArray(body.categories) ? body.categories : [];

  let reply = '';
  let suggestedHabit: any = null;

  if (msg.includes('analiza') || msg.includes('día') || msg.includes('hoy') || msg.includes('resumen') || msg.includes('progreso')) {
    if (totalToday === 0) {
      reply = `${userName}, hoy aún no tienes hábitos programados. Te recomiendo empezar con 1 o 2 hábitos pequeños (como tomar 1 vaso de agua al despertar o caminar 10 minutos) para construir tracción sin abrumarte.`;
    } else if (completedToday >= totalToday) {
      reply = `¡Excelente jornada, ${userName}! Ya completaste ${completedToday} de ${totalToday} hábitos de hoy y mantienes una adherencia semanal del ${weeklyRate}%. Tu mejor racha activa es de ${topStreak} días. Hoy puedes descansar tranquilo sabiendo que cumpliste tu rutina.`;
    } else {
      const nextNames = pendingHabits.slice(0, 2).map((h) => `"${h.title}"`).join(' y ');
      reply = `Hoy llevas ${completedToday} de ${totalToday} hábitos completados (${weeklyRate}% en la semana, mejor racha: ${topStreak} días). Aún te faltan ${nextNames}. Consejo rápido: elige el más corto de ellos y dedícale solo 2 minutos para activar el impulso.`;
    }
  } else if (msg.includes('cansad') || msg.includes('energ') || msg.includes('sueño') || msg.includes('fatiga') || msg.includes('estrés')) {
    reply = `Cuando la energía está baja, ${userName}, la regla de oro es "no fallar dos días seguidos", incluso si hoy haces el mínimo viable. Hidrátate con un vaso de agua, haz 3 respiraciones lentas (4-7-8) y reduce hoy tu meta a 5 minutos suaves.`;
    const calmCat = categories.find((c) => /sueño|mente|calma|descans/i.test(c.name)) || categories[0];
    if (calmCat) {
      suggestedHabit = {
        categoryId: calmCat.id,
        categoryName: calmCat.name,
        title: 'Pausa de respiración y agua',
        targetValue: 3,
        unitLabel: 'minutos',
        scheduledDays: [1, 2, 3, 4, 5, 6, 7],
        recommendedTimeOfDay: 'afternoon',
        reminderTime: '15:30',
        description: 'Tres minutos de respiración profunda y un vaso de agua para recuperar claridad.',
      };
    }
  } else if (msg.includes('mañana') || msg.includes('rutina') || msg.includes('sugier') || msg.includes('nuevo hábito') || msg.includes('crear')) {
    const studyOrMorningCat = categories.find((c) => /mente|product|salud|hidrat/i.test(c.name)) || categories[0];
    reply = `Para una rutina matutina efectiva sin fricción, aplica el apilamiento de hábitos: al levantarte toma 1 vaso de agua, respira 3 minutos con luz natural y define tu prioridad #1 del día antes de abrir redes sociales. Si quieres, puedes añadir directamente la sugerencia de abajo a tu lista.`;
    if (studyOrMorningCat) {
      suggestedHabit = {
        categoryId: studyOrMorningCat.id,
        categoryName: studyOrMorningCat.name,
        title: 'Bloque matutino sin pantallas (15 min)',
        targetValue: 15,
        unitLabel: 'minutos',
        scheduledDays: [1, 2, 3, 4, 5],
        recommendedTimeOfDay: 'morning',
        reminderTime: '07:30',
        description: 'Primeros 15 minutos del día con agua, luz natural y cero notificaciones.',
      };
    }
  } else if (msg.includes('racha') || msg.includes('constan') || msg.includes('disciplina') || msg.includes('motiva')) {
    reply = `${userName}, actualmente tu mejor racha es de ${topStreak} días. Para proteger tus rachas a largo plazo: 1) Programa un recordatorio fijo tras un hábito que ya haces (como el café), 2) Si un día tienes poco tiempo, cumple una versión mini (ej. 5 min en lugar de 30), y 3) Registra tu energía en el diario contextual para descubrir tus horas pico.`;
  } else if (msg.includes('estudi') || msg.includes('leer') || msg.includes('concentra') || msg.includes('enfoq')) {
    const learnCat = categories.find((c) => /aprend|mente|product/i.test(c.name)) || categories[0];
    reply = `Para estudiar con mayor retención, usa bloques de 25 minutos (técnica Pomodoro) con el Modo Enfoque Ambiental de la app y 5 minutos de descanso sin pantallas. Al terminar, escribe 2 líneas de resumen en tu diario contextual.`;
    if (learnCat) {
      suggestedHabit = {
        categoryId: learnCat.id,
        categoryName: learnCat.name,
        title: 'Sesión Pomodoro de enfoque',
        targetValue: 25,
        unitLabel: 'minutos',
        scheduledDays: [1, 2, 3, 4, 5],
        recommendedTimeOfDay: 'morning',
        reminderTime: '09:00',
        description: 'Bloque de 25 minutos de estudio o lectura profunda sin interrupciones.',
      };
    }
  } else {
    const firstPending = pendingHabits[0];
    reply = `¡Hola ${userName}! Con gusto te acompaño. Actualmente llevas ${completedToday}/${totalToday} hábitos completados hoy y una racha máxima de ${topStreak} días.${firstPending ? ` Si quieres aprovechar este momento, te sugiero avanzar con "${firstPending.title}".` : ''} Pregúntame cómo analizar tu progreso, organizar tu rutina matutina, manejar días de cansancio o mejorar tu enfoque.`;
  }

  return {
    reply,
    suggestedHabit,
    generatedAt: new Date().toISOString(),
    source: 'local-smart' as const,
  };
}

export async function generateCoachChatReply(
  body: CoachChatRequestBody,
  headerKey?: string | string[]
) {
  const message = (body.message || '').trim();
  if (!message) {
    throw new Error('Escribe un mensaje o pregunta para el asistente de IA.');
  }

  const apiKey = resolveGeminiApiKey(headerKey);
  if (!apiKey) {
    return buildFallbackCoachChatReply(body);
  }

  try {
    const ai = createGeminiClient(apiKey);
    const context = {
      userName: body.userName || 'usuario',
      timeOfDay: body.timeOfDay || 'morning',
      dailyFocus: body.dailyFocus || null,
      completedToday: body.completedToday ?? 0,
      totalToday: body.totalToday ?? 0,
      topStreak: body.topStreak ?? 0,
      weeklyRate: body.weeklyRate ?? 0,
      habits: (body.habits || []).slice(0, 15),
      categories: (body.categories || []).slice(0, 12),
      recentHistory: (body.history || []).slice(-6),
    };

    const response = await ai.models.generateContent({
      model: DEFAULT_GEMINI_MODEL,
      contents: `Contexto del usuario:\n${JSON.stringify(context)}\n\nMensaje actual del usuario: "${message}"`,
      config: {
        systemInstruction:
          'Eres el Coach de Hábitos y Bienestar IA de "Impulso Diario". ' +
          'Responde siempre en español natural, empático, práctico y directo (máximo 120 palabras). ' +
          'Usa los datos reales del usuario (hábitos, rachas, foco del día y progreso) para dar consejos concretos, nunca diagnósticos médicos. ' +
          'Si el usuario pide ideas, rutinas o crear un hábito, puedes incluir opcionalmente un objeto suggestedHabit usando uno de los categoryId disponibles en categories; si no aplica crear un hábito, deja hasSuggestedHabit en false.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: { type: Type.STRING },
            hasSuggestedHabit: { type: Type.BOOLEAN },
            suggestedHabit: {
              type: Type.OBJECT,
              properties: {
                categoryId: { type: Type.INTEGER },
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                targetValue: { type: Type.INTEGER },
                unitLabel: { type: Type.STRING },
                scheduledDays: { type: Type.ARRAY, items: { type: Type.INTEGER } },
                recommendedTimeOfDay: { type: Type.STRING },
                reminderTime: { type: Type.STRING },
              },
            },
          },
          required: ['reply', 'hasSuggestedHabit'],
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      return buildFallbackCoachChatReply(body);
    }

    const parsed = JSON.parse(rawText);
    const categories = body.categories || [];
    const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

    let suggestedHabit: any = null;
    if (parsed.hasSuggestedHabit && parsed.suggestedHabit?.title) {
      const s = parsed.suggestedHabit;
      const catId = categoryMap.has(Number(s.categoryId))
        ? Number(s.categoryId)
        : categories[0]?.id || 1;
      suggestedHabit = {
        categoryId: catId,
        categoryName: categoryMap.get(catId) || 'General',
        title: String(s.title).trim(),
        description: String(s.description || 'Hábito sugerido por tu Coach IA.').trim(),
        targetValue: Math.max(1, Math.round(Number(s.targetValue) || 1)),
        unitLabel: String(s.unitLabel || 'vez').trim(),
        scheduledDays:
          Array.isArray(s.scheduledDays) && s.scheduledDays.length > 0
            ? s.scheduledDays
            : [1, 2, 3, 4, 5, 6, 7],
        recommendedTimeOfDay: s.recommendedTimeOfDay || 'anytime',
        reminderTime: normalizeTime(s.reminderTime, '08:30'),
      };
    }

    return {
      reply: String(parsed.reply || '').trim() || buildFallbackCoachChatReply(body).reply,
      suggestedHabit,
      generatedAt: new Date().toISOString(),
      source: 'gemini' as const,
    };
  } catch (err) {
    console.warn('Gemini chat fallback activado:', err instanceof Error ? err.message : err);
    return buildFallbackCoachChatReply(body);
  }
}
