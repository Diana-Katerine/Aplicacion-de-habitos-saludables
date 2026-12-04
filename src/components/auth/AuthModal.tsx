import React, { useState } from 'react';
import { X, AlertCircle, CheckCircle2, ArrowLeft, KeyRound, Loader2 } from 'lucide-react';
import { User } from '../../types';
import { detectBrowserTimezone, StorageService } from '../../services/storage';
import { deriveNameFromEmail, isGenericPlaceholderName, resolveDisplayName } from '../../services/greeting';
import { ActionHint } from '../common/ActionHint';
import { apiService } from '../../services/apiService';

interface Props {
  isOpen: boolean;
  initialMode?: 'login' | 'register' | 'forgot';
  onClose: () => void;
  onSuccess: (user: User) => void;
}

export const AuthModal: React.FC<Props> = ({
  isOpen,
  initialMode = 'login',
  onClose,
  onSuccess,
}) => {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>(initialMode);
  const [fullName, setFullName] = useState('');
  const [hasManualNameEdit, setHasManualNameEdit] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedStarterHabit, setSelectedStarterHabit] = useState('tpl-1');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // States for password recovery flow (HU #7)
  const [forgotStep, setForgotStep] = useState<'request' | 'verify'>('request');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [generatedCodeHint, setGeneratedCodeHint] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  React.useEffect(() => {
    setMode(initialMode);
    setError(null);
    setSuccessNotice(null);
    setForgotStep('request');
    setResetCode('');
    setNewPassword('');
    setGeneratedCodeHint(null);
    if (isOpen) {
      setHasManualNameEdit(false);
    } else {
      setPassword('');
    }
  }, [initialMode, isOpen]);

  React.useEffect(() => {
    if (!isOpen || hasManualNameEdit) return;
    const savedName = StorageService.getSavedAccountName(email);
    if (savedName) {
      setFullName(savedName);
    }
  }, [email, isOpen, hasManualNameEdit]);

  React.useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleDemoLogin = async () => {
    setIsSubmitting(true);
    setError(null);
    const demoEmail = 'alex.vance@impulsodiario.com';
    const demoPassword = 'DemoPassword123!';
    try {
      let result;
      try {
        result = await apiService.login({ email: demoEmail, password: demoPassword });
      } catch {
        // Si el usuario demo no existe aún en el backend, lo registramos
        result = await apiService.register({
          email: demoEmail,
          password: demoPassword,
          fullName: 'Alex Vance',
          timezone: detectBrowserTimezone(),
          themePreference: 'LIGHT',
        });
      }
      StorageService.setUser(result.user);
      if (StorageService.getHabits(result.user.id).length === 0) {
        StorageService.seedUserRichDataset(result.user.id, result.user.timezone);
      }
      onSuccess(result.user);
      onClose();
    } catch {
      // Si la API no está disponible o falla, fallback seguro a datos locales demo
      const user = StorageService.getOrCreateDemoUser();
      onSuccess(user);
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRequestResetCode = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessNotice(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError('Por favor ingresa tu correo electrónico para enviarte las instrucciones.');
      return;
    }

    const { code } = StorageService.createPasswordResetToken(trimmedEmail);
    setGeneratedCodeHint(code);
    setForgotStep('verify');
    setSuccessNotice(
      `Hemos simulado el envío de un código de recuperación a ${trimmedEmail}. Código temporal: ${code}`
    );
  };

  const handleConfirmPasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessNotice(null);

    const trimmedEmail = email.trim();
    const res = StorageService.validateAndResetPassword(trimmedEmail, resetCode, newPassword);
    if (!res.success) {
      setError(res.error || 'Código incorrecto o expirado.');
      return;
    }

    setIsSubmitting(true);
    try {
      await apiService.resetPassword({ email: trimmedEmail, newPassword });
      setSuccessNotice('¡Tu contraseña ha sido actualizada con éxito! Ahora puedes iniciar sesión.');
      setPassword(newPassword);
      setForgotStep('request');
      setMode('login');
    } catch (err: any) {
      setError(err?.message || 'No se pudo actualizar la contraseña en el servidor.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password.trim()) {
      setError('Por favor completa todos los campos.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Por favor ingresa un correo electrónico válido.');
      return;
    }

    const timezone = detectBrowserTimezone();
    const activeTheme =
      typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
        ? 'DARK'
        : 'LIGHT';

    // En modo LOGIN solo validamos correo y contraseña contra la API (sin exigir nombre)
    if (mode === 'login') {
      setIsSubmitting(true);
      try {
        const result = await apiService.login({
          email: trimmedEmail,
          password,
        });

        StorageService.saveAccountProfile(
          trimmedEmail,
          result.user.fullName || deriveNameFromEmail(trimmedEmail) || 'Usuario',
          timezone,
          result.user.id
        );
        StorageService.setUser(result.user);
        onSuccess(result.user);
        onClose();
      } catch (err: any) {
        const msg = err?.message || 'Error al conectar con el servidor.';
        setError(
          msg.includes('Credenciales inválidas')
            ? 'Credenciales inválidas. Verifica tu correo y contraseña, o crea una cuenta nueva si aún no te has registrado.'
            : msg
        );
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    // En modo REGISTRO sí validamos contraseña mínima y nombre completo
    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    const savedProfile = StorageService.getSavedAccountProfile(trimmedEmail);
    const typedName = fullName.trim();

    if (!typedName) {
      setError('Por favor introduce tu nombre completo.');
      return;
    }

    if (isGenericPlaceholderName(typedName)) {
      setError('Por favor escribe tu nombre real para poder saludarte por tu nombre.');
      return;
    }

    const resolvedName = resolveDisplayName(typedName, trimmedEmail) || typedName;

    setIsSubmitting(true);

    try {
      const result = await apiService.register({
        email: trimmedEmail,
        password,
        fullName: resolvedName,
        timezone,
        themePreference: activeTheme,
      });

      StorageService.saveAccountProfile(trimmedEmail, resolvedName, timezone, result.user.id);
      StorageService.setUser(result.user);
      StorageService.initializeSeedData(result.user.id, false);

      if (selectedStarterHabit) {
        try {
          const template = StorageService.getTemplates().find((t) => t.id === selectedStarterHabit);
          if (template) {
            await apiService.createHabit({
              title: template.title,
              categoryId: template.categoryId,
              targetValue: template.targetValue,
              unitLabel: template.unitLabel,
              scheduledDays: template.scheduledDays,
            });
          }
        } catch (createErr) {
          console.warn('No se pudo registrar hábito inicial en la API:', createErr);
        }
      }

      onSuccess(result.user);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Error al conectar con el servidor.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Autenticación de cuenta"
      className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-3 sm:p-5 bg-[#17191c]/35 dark:bg-[#050709]/75 backdrop-blur-sm overflow-y-auto"
    >
      <div className="relative w-full max-w-md steep-modal p-5 sm:p-8 my-auto max-h-[calc(100dvh-1.5rem)] sm:max-h-[90dvh] overflow-y-auto overscroll-contain">
        <ActionHint
          message="Cerrará esta ventana sin iniciar sesión"
          tone="neutral"
          position="bottom"
          align="right"
          className="!absolute right-3.5 top-3.5 sm:right-4 sm:top-4"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="w-11 h-11 rounded-full border border-[#ececec] dark:border-[#252e3a] bg-[#fafafb] dark:bg-[#1b222b] text-[#5c616d] dark:text-[#9aa4b2] hover:text-[#b91c1c] dark:hover:text-[#fca5a5] hover:bg-[#fee2e2]/60 dark:hover:bg-[#7f1d1d]/30 hover:border-[#ef4444]/40 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-6 h-6 stroke-[2.5]" />
          </button>
        </ActionHint>

        <div className="text-center pb-2 px-10 sm:px-8">
          <h2 className="font-signifier font-normal text-[25px] sm:text-[30px] leading-[1.2] tracking-[-0.015em] text-[#17191c] dark:text-[#f1f5f9]">
            {mode === 'login'
              ? 'Iniciar sesión'
              : mode === 'register'
              ? 'Crea tu cuenta'
              : 'Recuperar contraseña'}
          </h2>
          <p className="text-[13px] sm:text-[14px] text-[#777b86] dark:text-[#9aa4b2] mt-1.5">
            {mode === 'login'
              ? 'Accede a tus hábitos diarios y rachas continuas.'
              : mode === 'register'
              ? 'Empieza a transformar tu rutina con 1 minuto al día.'
              : 'Ingresa tu correo para restablecer tu acceso.'}
          </p>
        </div>

        {/* HU #1 Confirmation notice / HU #7 recovery feedback */}
        {successNotice && (
          <div className="mt-4 p-3 rounded-[16px] bg-[#ecfdf5] dark:bg-[#064e3b]/30 border border-[#059669]/30 text-[#065f46] dark:text-[#6ee7b7] text-[13px] flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="leading-relaxed">{successNotice}</span>
          </div>
        )}

        {error && (
          <div className="mt-4 p-3 rounded-[16px] bg-[#fbe1d1] dark:bg-[#241814] border border-transparent dark:border-[#4a2d20] text-[#5d2a1a] dark:text-[#fbdac7] text-[13px] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* FORGOT PASSWORD MODE (HU #7) */}
        {mode === 'forgot' ? (
          forgotStep === 'request' ? (
            <form onSubmit={handleRequestResetCode} className="mt-5 space-y-4">
              <div>
                <label className="block text-[13px] text-[#777b86] dark:text-[#9aa4b2] mb-1.5">
                  Correo electrónico registrado
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu@correo.com"
                  className="w-full px-4 py-2.5 rounded-[16px] bg-white dark:bg-[#1b222b] border border-[#ececec] dark:border-[#252e3a] text-[#17191c] dark:text-[#f1f5f9] placeholder-[#a3a6af] dark:placeholder-[#6f7a8a] text-[15px] focus:outline-none focus:border-[#17191c] dark:focus:border-[#34d399]"
                />
              </div>

              <button
                type="submit"
                className="w-full mt-2 py-3 rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-[15px] font-medium transition-colors cursor-pointer flex items-center justify-center gap-2 shadow-sm"
              >
                <KeyRound className="w-4 h-4" />
                <span>Enviar código de recuperación</span>
              </button>

              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setMode('login');
                  }}
                  className="inline-flex items-center gap-1.5 text-[13px] text-emerald-600 dark:text-emerald-400 font-medium hover:underline cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Volver a iniciar sesión
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleConfirmPasswordReset} className="mt-5 space-y-4">
              <div>
                <label className="block text-[13px] text-[#777b86] dark:text-[#9aa4b2] mb-1.5">
                  Código de 6 dígitos
                </label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  placeholder={generatedCodeHint || '123456'}
                  className="w-full px-4 py-2.5 tracking-widest text-center font-mono rounded-[16px] bg-white dark:bg-[#1b222b] border border-[#ececec] dark:border-[#252e3a] text-[#17191c] dark:text-[#f1f5f9] placeholder-[#a3a6af] dark:placeholder-[#6f7a8a] text-[18px] focus:outline-none focus:border-[#17191c] dark:focus:border-[#34d399]"
                />
              </div>

              <div>
                <label className="block text-[13px] text-[#777b86] dark:text-[#9aa4b2] mb-1.5">
                  Nueva contraseña (mínimo 6 caracteres)
                </label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-4 py-2.5 rounded-[16px] bg-white dark:bg-[#1b222b] border border-[#ececec] dark:border-[#252e3a] text-[#17191c] dark:text-[#f1f5f9] placeholder-[#a3a6af] dark:placeholder-[#6f7a8a] text-[15px] focus:outline-none focus:border-[#17191c] dark:focus:border-[#34d399]"
                />
              </div>

              <button
                type="submit"
                className="w-full mt-2 py-3 rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-[15px] font-medium transition-colors cursor-pointer shadow-sm"
              >
                Establecer nueva contraseña
              </button>

              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => setForgotStep('request')}
                  className="inline-flex items-center gap-1.5 text-[13px] text-[#777b86] dark:text-[#9aa4b2] hover:text-[#17191c] dark:hover:text-white cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Cambiar correo
                </button>
              </div>
            </form>
          )
        ) : (
          /* LOGIN & REGISTER MODES */
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-[13px] text-[#777b86] dark:text-[#9aa4b2] mb-1.5">
                  Nombre completo
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => {
                    setHasManualNameEdit(true);
                    setFullName(e.target.value);
                  }}
                  placeholder="Ej: Diana Pérez"
                  className="w-full px-4 py-2.5 rounded-[16px] bg-white dark:bg-[#1b222b] border border-[#ececec] dark:border-[#252e3a] text-[#17191c] dark:text-[#f1f5f9] placeholder-[#a3a6af] dark:placeholder-[#6f7a8a] text-[15px] focus:outline-none focus:border-[#17191c] dark:focus:border-[#34d399]"
                />
              </div>
            )}

            <div>
              <label className="block text-[13px] text-[#777b86] dark:text-[#9aa4b2] mb-1.5">
                Correo electrónico
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu@correo.com"
                className="w-full px-4 py-2.5 rounded-[16px] bg-white dark:bg-[#1b222b] border border-[#ececec] dark:border-[#252e3a] text-[#17191c] dark:text-[#f1f5f9] placeholder-[#a3a6af] dark:placeholder-[#6f7a8a] text-[15px] focus:outline-none focus:border-[#17191c] dark:focus:border-[#34d399]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-[13px] text-[#777b86] dark:text-[#9aa4b2]">
                  Contraseña
                </label>
                {/* HU #2 - Enlace visible a recuperación de contraseña */}
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setSuccessNotice(null);
                      setMode('forgot');
                    }}
                    className="text-[12px] text-[#059669] dark:text-[#34d399] hover:underline cursor-pointer"
                  >
                    ¿Olvidaste tu contraseña?
                  </button>
                )}
              </div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-2.5 rounded-[16px] bg-white dark:bg-[#1b222b] border border-[#ececec] dark:border-[#252e3a] text-[#17191c] dark:text-[#f1f5f9] placeholder-[#a3a6af] dark:placeholder-[#6f7a8a] text-[15px] focus:outline-none focus:border-[#17191c] dark:focus:border-[#34d399]"
              />
            </div>

            {mode === 'register' && (
              <div className="pt-1">
                <label className="block text-[13px] text-[#777b86] dark:text-[#9aa4b2] mb-2">
                  Primer hábito sugerido para hoy
                </label>
                <div className="space-y-2">
                  {[
                    { id: 'tpl-1', title: 'Tomar 8 vasos de agua', meta: '8 vasos' },
                    { id: 'tpl-2', title: 'Caminar 20 minutos', meta: '20 min' },
                    { id: 'tpl-3', title: 'Meditación matutina', meta: '10 min' },
                  ].map((item) => {
                    const selected = selectedStarterHabit === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedStarterHabit(item.id)}
                        className={`w-full flex items-center justify-between gap-2 px-3.5 sm:px-4 py-2.5 rounded-[16px] text-[13px] sm:text-[14px] text-left cursor-pointer transition-colors border ${
                          selected
                            ? 'bg-[#ECFDF5] dark:bg-[#059669]/18 border-[#059669] dark:border-[#34d399] text-[#17191c] dark:text-[#f1f5f9] font-medium'
                            : 'bg-[#f2f2f3] dark:bg-[#1b222b] border-transparent dark:border-[#252e3a] hover:bg-[#e8e8ea] dark:hover:bg-[#252e3a] text-[#17191c] dark:text-[#f1f5f9]'
                        }`}
                      >
                        <span className="min-w-0 break-words">{item.title}</span>
                        <span
                          className={`text-[12px] tabular-nums shrink-0 ${
                            selected ? 'text-[#047857] dark:text-[#34d399]' : 'text-[#777b86] dark:text-[#9aa4b2]'
                          }`}
                        >
                          {item.meta}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-3 p-3 rounded-[14px] bg-[#F8FAFC] dark:bg-[#1E293B]/40 border border-[#E2E8F0] dark:border-[#334155] text-[12px] text-[#64748B] dark:text-[#94A3B8] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0" />
                  <span>Te enviaremos un correo de confirmación y bienvenida al registrarte.</span>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full mt-2 py-3 rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:opacity-60 disabled:cursor-not-allowed text-white text-[15px] font-medium transition-colors cursor-pointer shadow-sm flex items-center justify-center gap-2"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {isSubmitting
                  ? 'Conectando...'
                  : mode === 'login'
                  ? 'Entrar a mi cuenta'
                  : 'Crear cuenta y comenzar'}
              </span>
            </button>
          </form>
        )}

        {mode !== 'forgot' && (
          <div className="mt-4 pt-4 border-t border-[#ececec] dark:border-[#252e3a] space-y-1.5">
            <button
              type="button"
              onClick={handleDemoLogin}
              className="w-full py-2.5 rounded-full bg-transparent hover:bg-emerald-50 dark:hover:bg-slate-800 border border-emerald-300 dark:border-emerald-750 hover:border-emerald-500 text-[14px] font-medium text-emerald-700 dark:text-emerald-300 transition-colors cursor-pointer"
            >
              Acceder con cuenta demo (Alex)
            </button>
            <p className="text-center text-[12px] text-[#777b86] dark:text-[#9aa4b2]">
              Explora la rutina real de Alex Vance: 95 días de historial, rachas activas, diario e insignias.
            </p>
          </div>
        )}

        {mode !== 'forgot' && (
          <div className="text-center mt-4 text-[13px] text-[#777b86] dark:text-[#9aa4b2]">
            {mode === 'login' ? (
              <span>
                ¿Aún no tienes cuenta?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setSuccessNotice(null);
                    setMode('register');
                  }}
                  className="text-emerald-600 dark:text-emerald-400 font-semibold hover:underline cursor-pointer"
                >
                  Regístrate gratis
                </button>
              </span>
            ) : (
              <span>
                ¿Ya tienes cuenta?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setSuccessNotice(null);
                    setMode('login');
                  }}
                  className="text-emerald-600 dark:text-emerald-400 font-semibold hover:underline cursor-pointer"
                >
                  Inicia sesión
                </button>
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
