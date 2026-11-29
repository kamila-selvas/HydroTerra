import { Link } from 'react-router-dom';
import { Button } from '@/shared/components/Button';

export function NotFoundPage() {
  return (
    <div className="flex min-h-[calc(100vh-64px)] items-center justify-center bg-surface-bg px-4 py-10">
      <div className="w-full max-w-md rounded-md border border-border-subtle bg-surface-card p-8 text-center">
        <div className="font-mono text-4xl font-extrabold text-ink-secondary">404</div>
        <h1 className="mt-2 text-2xl font-extrabold text-ink-primary">Página no encontrada</h1>
        <p className="mt-2 text-sm text-ink-secondary">
          La ruta solicitada no existe o fue movida dentro de HydroTerra.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/parcels">
            <Button variant="primary">Ir al explorador 2D</Button>
          </Link>
          <Link to="/dashboard">
            <Button variant="outline">Ir al panel principal</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
