import { cn } from '@/shared/lib/utils'
import { InboxIcon } from 'lucide-react'

interface EmptyStateProps {
  title?: string
  description?: string
  icon?: React.ReactNode
  action?: React.ReactNode
  className?: string
}

export function EmptyState({
  title = 'Sin datos',
  description = 'No hay registros disponibles.',
  icon,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3 py-16 text-center text-muted-foreground',
        className,
      )}
    >
      <div className="rounded-full bg-muted p-4">
        {icon ?? <InboxIcon className="h-8 w-8 opacity-50" />}
      </div>
      <div>
        <p className="font-medium text-sm text-foreground">{title}</p>
        <p className="text-xs mt-1 max-w-xs">{description}</p>
      </div>
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}
