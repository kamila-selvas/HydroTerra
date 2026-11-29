import { Check } from 'lucide-react'
import { cn } from '@/shared/lib/utils'

export interface StepItem {
  number: 1 | 2 | 3 | 4
  title: string
  description: string
}

export const IMPORT_STEPS: StepItem[] = [
  { number: 1, title: 'Subir archivo', description: 'CSV o Excel (máx. 10 MB)' },
  { number: 2, title: 'Mapeo de columnas', description: 'Asignar campos del sistema' },
  { number: 3, title: 'Vista previa', description: 'Validación de filas' },
  { number: 4, title: 'Confirmación', description: 'Resultado de carga' },
]

interface ImportStepperProps {
  currentStep: 1 | 2 | 3 | 4
}

export function ImportStepper({ currentStep }: ImportStepperProps) {
  return (
    <nav aria-label="Pasos de importación" className="w-full">
      <ol className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {IMPORT_STEPS.map((step) => {
          const isCompleted = currentStep > step.number
          const isActive = currentStep === step.number

          return (
            <li
              key={step.number}
              className={cn(
                'flex items-center gap-3 rounded-lg border p-3 transition-colors',
                isActive && 'border-primary bg-primary-50/60 dark:bg-primary-900/20',
                isCompleted && 'border-green-200 bg-green-50/50 dark:border-green-900 dark:bg-green-900/10',
                !isActive && !isCompleted && 'border-border bg-card opacity-70',
              )}
            >
              <div
                className={cn(
                  'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                  isActive && 'bg-primary text-primary-foreground',
                  isCompleted && 'bg-green-600 text-white',
                  !isActive && !isCompleted && 'bg-muted text-muted-foreground',
                )}
              >
                {isCompleted ? <Check className="h-4 w-4" /> : step.number}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold truncate">{step.title}</p>
                <p className="text-[11px] text-muted-foreground truncate">{step.description}</p>
              </div>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
