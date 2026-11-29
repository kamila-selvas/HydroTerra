import { AlertOctagon, CheckCircle2, Info, X } from 'lucide-react';
import { useUiStore } from '@/shared/stores/useUiStore';
import { cn } from '@/shared/utils/cn';

export function ToastViewport() {
  const toasts = useUiStore((s) => s.toasts);
  const removeToast = useUiStore((s) => s.removeToast);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-[60] flex max-w-sm flex-col gap-2"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cn(
            'flex items-center gap-2.5 rounded border-l-4 bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-lg',
            t.variant === 'success' && 'border-l-emerald-500',
            t.variant === 'error' && 'border-l-red-500',
            t.variant === 'warning' && 'border-l-amber-400',
            t.variant === 'info' && 'border-l-sky-400',
          )}
        >
          {t.variant === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          ) : t.variant === 'error' ? (
            <AlertOctagon className="h-4 w-4 shrink-0 text-red-400" />
          ) : (
            <Info className="h-4 w-4 shrink-0 text-sky-300" />
          )}
          <span className="flex-1">{t.message}</span>
          <button
            type="button"
            onClick={() => removeToast(t.id)}
            className="rounded p-0.5 text-slate-300 hover:text-white"
            aria-label="Cerrar notificación"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
