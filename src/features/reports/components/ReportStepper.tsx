import { Check } from 'lucide-react'
import { cn } from '@/shared/lib/utils'

interface StepDef {
  number: 1 | 2 | 3
  title: string
  description: string
}

const REPORT_STEPS: StepDef[] = [
  { number: 1, title: 'Tipo de reporte', description: 'RF-10.1 a RF-10.6 o completo' },
  { number: 2, title: 'Parámetros', description: 'Parcela, fechas y secciones' },
  { number: 3, title: 'Vista previa y descarga', description: 'Hoja A4 · PDF / Excel' },
]

interface ReportStepperProps {
  currentStep: 1 | 2 | 3
  onStepClick?: (step: 1 | 2 | 3) => void
}

export function ReportStepper({ currentStep, onStepClick }: ReportStepperProps) {
  return (
    <nav aria-label="Pasos del constructor de reportes" className="w-full">
      <ol className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {REPORT_STEPS.map((step) => {
          const isCompleted = currentStep > step.number
          const isActive = currentStep === step.number
          const clickable = Boolean(onStepClick && step.number < currentStep)

          return (
            <li key={step.number}>
              <button
                type="button"
                disabled={!clickable}
                onClick={() => clickable && onStepClick?.(step.number)}
                className={cn(
                  'w-full text-left flex items-center gap-3 rounded-lg border p-3 transition-colors',
                  isActive && 'border-primary bg-primary-50/70 dark:bg-primary-900/20',
                  isCompleted &&
                    'border-green-200 bg-green-50/60 dark:border-green-900 dark:bg-green-900/15 hover:border-green-400 cursor-pointer',
                  !isActive && !isCompleted && 'border-border bg-card opacity-70 cursor-default',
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
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
