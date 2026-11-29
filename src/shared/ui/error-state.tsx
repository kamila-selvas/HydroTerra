import { AlertTriangle } from 'lucide-react'
import { cn } from '@/shared/lib/utils'

interface ErrorStateProps {
  title?: string
  message?: string
  retry?: () => void
  className?: string
}

export function ErrorState({
  title = 'Error al cargar datos',
  message = 'Ocurrió un problema al obtener la información. Intenta de nuevo.',
  retry,
  className,
}: ErrorStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3 py-16 text-center',
        className,
      )}
    >
      <div className="rounded-full bg-destructive/10 p-4">
        <AlertTriangle className="h-8 w-8 text-destructive" />
      </div>
      <div>
        <p className="font-semibold text-sm text-foreground">{title}</p>
        <p className="text-xs mt-1 max-w-xs text-muted-foreground">{message}</p>
      </div>
      {retry && (
        <button
          onClick={retry}
          className="mt-2 px-4 py-1.5 rounded-md bg-primary text-primary-foreground text-sm hover:bg-primary/90 transition-colors"
        >
          Reintentar
        </button>
      )}
    </div>
  )
}
