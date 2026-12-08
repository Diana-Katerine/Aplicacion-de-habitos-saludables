import React, { useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  X,
  Send,
  KeyRound,
  Plus,
  Check,
  Bot,
  Loader2,
  Trash2,
} from 'lucide-react';
import {
  AiHabitSuggestion,
  Category,
  DailyFocus,
  HabitWithTodayLog,
  User,
} from '../../types';
import {
  AiCoachChatMessage,
  AiStatusResponse,
  fetchAiStatus,
  sendAiCoachMessage,
} from '../../services/aiCoachChat';
import { getSavedGeminiApiKey, setSavedGeminiApiKey } from '../../services/aiConfig';
import { getGreetingFirstName } from '../../services/greeting';

interface Props {
  user: User;
  todayHabits: HabitWithTodayLog[];
  dailyFocus: DailyFocus | null;
  categories: Category[];
  isOpenExternal?: boolean;
  onToggleOpen?: (open: boolean) => void;
  onBeforeSend?: () => boolean;
  onAddSuggestedHabit: (suggestion: AiHabitSuggestion) => void;
}

const QUICK_PROMPTS = [
  'Analiza mi día de hoy',
  'Estoy cansado, ¿qué me recomiendas?',
  'Sugiéreme una rutina matutina',
  '¿Cómo protejo mi racha?',
];

export const AiCoachWidget: React.FC<Props> = ({
  user,
  todayHabits,
  dailyFocus,
  categories,
  isOpenExternal,
  onToggleOpen,
  onBeforeSend,
  onAddSuggestedHabit,
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = isOpenExternal !== undefined ? isOpenExternal : internalOpen;

  const setOpen = (next: boolean) => {
    if (onToggleOpen) {
      onToggleOpen(next);
    } else {
      setInternalOpen(next);
    }
  };

  const firstName = getGreetingFirstName(user.fullName, user.email);

  const [messages, setMessages] = useState<AiCoachChatMessage[]>(() => [
    {
      id: 'welcome-1',
      role: 'assistant',
      content: `¡Hola ${firstName}! Soy tu Coach IA de Impulso Diario. Pregúntame cómo va tu progreso hoy, pídeme una rutina rápida o ideas para mantener tus rachas.`,
      timestamp: new Date().toISOString(),
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aiStatus, setAiStatus] = useState<AiStatusResponse | null>(null);
  const [showKeyConfig, setShowKeyConfig] = useState(false);
  const [apiKeyDraft, setApiKeyDraft] = useState(() => getSavedGeminiApiKey());
  const [keySavedNotice, setKeySavedNotice] = useState<string | null>(null);
  const [addedHabitTitles, setAddedHabitTitles] = useState<Set<string>>(new Set());

  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const refreshStatus = async () => {
    try {
      const status = await fetchAiStatus();
      setAiStatus(status);
    } catch {
      setAiStatus({ connected: true, mode: 'local-smart', hasGeminiKey: false, model: 'local' });
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    void refreshStatus();
    window.setTimeout(() => inputRef.current?.focus(), 80);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending, isOpen]);

  const handleSend = async (rawText?: string) => {
    const text = (rawText !== undefined ? rawText : inputValue).trim();
    if (!text || isSending) return;
    if (onBeforeSend && !onBeforeSend()) return;

    const userMsg: AiCoachChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (rawText === undefined) setInputValue('');
    setError(null);
    setIsSending(true);

    try {
      const response = await sendAiCoachMessage({
        message: text,
        user,
        todayHabits,
        dailyFocus,
        categories,
        history: nextHistory,
      });

      const assistantMsg: AiCoachChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: response.reply,
        suggestedHabit: response.suggestedHabit || null,
        source: response.source,
        timestamp: response.generatedAt || new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al consultar el Coach IA.');
    } finally {
      setIsSending(false);
    }
  };

  const handleSaveApiKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavedGeminiApiKey(apiKeyDraft);
    await refreshStatus();
    setKeySavedNotice(
      apiKeyDraft.trim()
        ? 'Clave Gemini guardada en tu navegador. El asistente usará Gemini API en vivo.'
        : 'Clave eliminada. Se usará el motor contextual inteligente.'
    );
    window.setTimeout(() => setKeySavedNotice(null), 3500);
  };

  const handleClearKey = async () => {
    setApiKeyDraft('');
    setSavedGeminiApiKey('');
    await refreshStatus();
    setKeySavedNotice('Clave eliminada. Modo contextual activo.');
    window.setTimeout(() => setKeySavedNotice(null), 3000);
  };

  const handleAddHabitFromChat = (
    suggested: NonNullable<AiCoachChatMessage['suggestedHabit']>
  ) => {
    const fullSuggestion: AiHabitSuggestion = {
      id: `chat-sug-${Date.now()}`,
      categoryId: suggested.categoryId,
      categoryName: suggested.categoryName,
      title: suggested.title,
      description: suggested.description,
      whyItFits: 'Sugerido directamente por tu Coach IA',
      targetValue: suggested.targetValue,
      unitLabel: suggested.unitLabel,
      scheduledDays: suggested.scheduledDays,
      recommendedTimeOfDay: suggested.recommendedTimeOfDay,
      reminderTime: suggested.reminderTime,
      popularityTag: 'Coach IA',
    };
    onAddSuggestedHabit(fullSuggestion);
    setAddedHabitTitles((prev) => new Set([...prev, suggested.title.toLowerCase()]));
  };

  return (
    <>
      {/* Botón flotante para abrir el Coach IA desde cualquier pantalla */}
      <div className="fixed bottom-5 left-5 z-40 print:hidden">
        <button
          type="button"
          onClick={() => setOpen(!isOpen)}
          aria-expanded={isOpen}
          aria-label="Abrir Coach IA de hábitos"
          className="min-h-[48px] px-4 py-2.5 rounded-full bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 hover:from-emerald-700 hover:to-cyan-700 text-white shadow-lg shadow-emerald-600/30 border border-emerald-400/30 inline-flex items-center gap-2 text-sm font-semibold transition-all hover:scale-105 cursor-pointer focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
        >
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>Coach IA</span>
          <span className="w-2 h-2 rounded-full bg-emerald-200 animate-pulse" />
        </button>
      </div>

      {/* Ventana de Chat con Coach IA */}
      {isOpen && (
        <section
          role="dialog"
          aria-label="Asistente Coach IA de Impulso Diario"
          className="fixed inset-x-3 bottom-20 sm:inset-x-auto sm:left-5 sm:bottom-20 z-50 sm:w-[420px] max-h-[76dvh] flex flex-col rounded-2xl bg-white dark:bg-[#141920] border border-slate-200 dark:border-slate-700/80 shadow-2xl overflow-hidden"
        >
          {/* Header */}
          <header className="px-4 py-3.5 bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 text-white flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <Bot className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-bold leading-tight truncate">
                  Coach IA · Impulso Diario
                </h2>
                <p className="text-[11px] text-emerald-50/90 flex items-center gap-1.5 mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-200 inline-block" />
                  <span>
                    {aiStatus?.mode === 'gemini'
                      ? `Conectado · Gemini (${aiStatus.model})`
                      : 'Conectado · Motor Inteligente Local'}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setShowKeyConfig((prev) => !prev)}
                title="Configurar clave Gemini API"
                aria-label="Configurar clave Gemini API"
                className={`p-2 rounded-lg transition-colors cursor-pointer ${
                  showKeyConfig ? 'bg-white/25' : 'hover:bg-white/15'
                }`}
              >
                <KeyRound className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Cerrar Coach IA"
                className="p-2 rounded-lg hover:bg-white/15 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </header>

          {/* Panel opcional para conectar clave Gemini API */}
          {showKeyConfig && (
            <form
              onSubmit={handleSaveApiKey}
              className="p-3.5 bg-slate-50 dark:bg-slate-900/90 border-b border-slate-200 dark:border-slate-800 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Clave de Google Gemini API (opcional)
                </label>
                {apiKeyDraft && (
                  <button
                    type="button"
                    onClick={handleClearKey}
                    className="text-[11px] text-rose-600 dark:text-rose-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    Limpiar
                  </button>
                )}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                Sin clave funciona el Motor Contextual Local. Si agregas tu API Key de Google AI Studio, se usará Gemini en vivo.
              </p>
              <div className="flex items-center gap-2">
                <input
                  type="password"
                  value={apiKeyDraft}
                  onChange={(e) => setApiKeyDraft(e.target.value)}
                  placeholder="AIzaSy..."
                  className="flex-1 min-w-0 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium cursor-pointer shrink-0"
                >
                  Guardar
                </button>
              </div>
              {keySavedNotice && (
                <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                  {keySavedNotice}
                </p>
              )}
            </form>
          )}

          {/* Lista de mensajes */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/50 dark:bg-[#0f131a]">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              const isAdded =
                msg.suggestedHabit &&
                addedHabitTitles.has(msg.suggestedHabit.title.toLowerCase());

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed shadow-xs ${
                      isUser
                        ? 'bg-emerald-600 text-white rounded-br-sm'
                        : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-bl-sm'
                    }`}
                  >
                    <p className="whitespace-pre-line">{msg.content}</p>
                  </div>

                  {msg.suggestedHabit && (
                    <div className="mt-2 max-w-[88%] w-full rounded-xl p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[10px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                            Hábito recomendado · {msg.suggestedHabit.categoryName}
                          </span>
                          <p className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">
                            {msg.suggestedHabit.title}
                          </p>
                          <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                            Meta: {msg.suggestedHabit.targetValue} {msg.suggestedHabit.unitLabel}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={Boolean(isAdded)}
                        onClick={() => handleAddHabitFromChat(msg.suggestedHabit!)}
                        className={`w-full py-1.5 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                          isAdded
                            ? 'bg-emerald-200 dark:bg-emerald-900/60 text-emerald-900 dark:text-emerald-200 cursor-default'
                            : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        }`}
                      >
                        {isAdded ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Añadido a tu rutina</span>
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" />
                            <span>Añadir hábito con 1 clic</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}

            {isSending && (
              <div className="flex items-start">
                <div className="rounded-2xl rounded-bl-sm px-3.5 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 inline-flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                  <span>Analizando tu rutina...</span>
                </div>
              </div>
            )}

            {error && (
              <p className="text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <div ref={scrollEndRef} />
          </div>

          {/* Prompts rápidos */}
          <div className="px-3 py-2 bg-white dark:bg-[#141920] border-t border-slate-100 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={isSending}
                onClick={() => void handleSend(q)}
                className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 border border-slate-200 dark:border-slate-700 hover:border-emerald-300 text-[11px] font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input de envío */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSend();
            }}
            className="p-3 bg-white dark:bg-[#141920] border-t border-slate-200 dark:border-slate-800 flex items-center gap-2"
          >
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Pregúntale a tu Coach IA..."
              disabled={isSending}
              className="flex-1 min-w-0 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-transparent focus:border-emerald-500 text-sm text-slate-900 dark:text-white placeholder-slate-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!inputValue.trim() || isSending}
              aria-label="Enviar mensaje al Coach IA"
              className="w-10 h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      )}
    </>
  );
};
