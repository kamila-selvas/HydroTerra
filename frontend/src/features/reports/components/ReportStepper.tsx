import { Check } from 'lucide-react';
import { cn } from '@/shared/utils/cn';

interface StepDef {
  number: 1 | 2 | 3;
  title: string;
  description: string;
}

const REPORT_STEPS: StepDef[] = [
  { number: 1, title: 'Tipo de reporte', description: 'RF-10.1 a RF-10.6 o completo' },
  { number: 2, title: 'Parámetros', description: 'Parcela, fechas y secciones' },
  { number: 3, title: 'Vista previa y descarga', description: 'Hoja A4 · PDF / Excel' },
];

interface ReportStepperProps {
  currentStep: 1 | 2 | 3;
  onStepClick?: (step: 1 | 2 | 3) => void;
}

export function ReportStepper({ currentStep, onStepClick }: ReportStepperProps) {
  return (
    <nav aria-label="Pasos del constructor de reportes" className="w-full">
      <ol className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {REPORT_STEPS.map((step) => {
          const isCompleted = currentStep > step.number;
          const isActive = currentStep === step.number;
          const clickable = Boolean(onStepClick && step.number < currentStep);

          return (
            <li key={step.number}>
              <button
                type="button"
                disabled={!clickable}
                onClick={() => clickable && onStepClick?.(step.number)}
                className={cn(
                  'flex w-full items-center gap-3 rounded-md border p-3 text-left transition-colors',
                  isActive && 'border-hydro bg-hydro-tint',
                  isCompleted &&
                    'cursor-pointer border-[#16A34A] bg-status-success-bg hover:border-brand-forest',
                  !isActive && !isCompleted && 'cursor-default border-border-subtle bg-surface-card opacity-75',
                )}
              >
                <div
                  className={cn(
                    'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold',
                    isActive && 'bg-hydro text-white',
                    isCompleted && 'bg-brand-secondary text-white',
                    !isActive && !isCompleted && 'bg-surface-subtle text-ink-secondary',
                  )}
                >
                  {isCompleted ? <Check className="h-4 w-4" /> : step.number}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-ink-primary">{step.title}</p>
                  <p className="truncate text-[11px] text-ink-secondary">{step.description}</p>
                </div>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
