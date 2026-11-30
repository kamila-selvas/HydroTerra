import { Check } from 'lucide-react';
import { cn } from '@/shared/utils/cn';

export interface StepItem {
  number: 1 | 2 | 3 | 4;
  title: string;
  description: string;
}

const IMPORT_STEPS: StepItem[] = [
  { number: 1, title: 'Subir archivo', description: 'CSV o Excel (máx. 10 MB)' },
  { number: 2, title: 'Mapeo de columnas', description: 'Asignar campos del sistema' },
  { number: 3, title: 'Vista previa', description: 'Validación de filas' },
  { number: 4, title: 'Confirmación', description: 'Resultado de carga' },
];

interface ImportStepperProps {
  currentStep: 1 | 2 | 3 | 4;
}

export function ImportStepper({ currentStep }: ImportStepperProps) {
  return (
    <nav aria-label="Pasos de importación" className="w-full">
      <ol className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {IMPORT_STEPS.map((step) => {
          const isCompleted = currentStep > step.number;
          const isActive = currentStep === step.number;

          return (
            <li
              key={step.number}
              className={cn(
                'flex items-center gap-3 rounded-md border p-3 transition-colors',
                isActive && 'border-hydro bg-hydro-tint',
                isCompleted && 'border-[#16A34A] bg-status-success-bg',
                !isActive && !isCompleted && 'border-border-subtle bg-surface-card opacity-75',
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
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
