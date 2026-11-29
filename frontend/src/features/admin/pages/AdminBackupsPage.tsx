import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { HardDriveDownload } from 'lucide-react';
import { Badge } from '@/shared/components/Badge';
import { Button } from '@/shared/components/Button';
import { ConfirmDialog } from '@/shared/components/Modal';
import { DemoModeBanner, LoadingSkeleton } from '@/shared/components/StateFeedback';
import { adminService } from '@/features/admin/services/adminService';
import { useUiStore } from '@/shared/stores/useUiStore';

export function AdminBackupsPage() {
  const queryClient = useQueryClient();
  const addToast = useUiStore((s) => s.addToast);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const { data: backups = [], isLoading } = useQuery({
    queryKey: ['admin-backups'],
    queryFn: () => adminService.listBackups(),
  });

  const backupMutation = useMutation({
    mutationFn: () => adminService.requestManualBackup(),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-backups'] });
      addToast('Solicitud simulada registrada (requiere servicio backend para respaldo real).', 'info');
    },
  });

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-[1320px] space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border-light pb-4">
          <div>
            <h1 className="text-2xl font-extrabold text-ink-primary">
              Gestión y monitoreo de respaldos
            </h1>
            <p className="mt-1 text-sm text-ink-secondary">
              Interfaz administrativa para consultar y solicitar copias de seguridad de la plataforma.
            </p>
          </div>
          <Button variant="primary" onClick={() => setConfirmOpen(true)}>
            <HardDriveDownload className="h-4 w-4" aria-hidden="true" /> Solicitar respaldo manual
          </Button>
        </div>

        <DemoModeBanner message="La ejecución real, periodicidad y almacenamiento de respaldos dependen de los servicios que implementará el equipo de backend." />

        {isLoading ? (
          <LoadingSkeleton rows={3} />
        ) : (
          <div className="overflow-x-auto rounded-md border border-border-subtle bg-surface-card">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border-subtle bg-surface-bg text-xs uppercase tracking-wider">
                  <th className="px-4 py-3 font-bold">Archivo ilustrativo</th>
                  <th className="px-4 py-3 font-bold">Fecha</th>
                  <th className="px-4 py-3 font-bold">Tamaño aprox.</th>
                  <th className="px-4 py-3 font-bold">Tipo</th>
                  <th className="px-4 py-3 font-bold">Estado</th>
                </tr>
              </thead>
              <tbody>
                {backups.map((b) => (
                  <tr key={b.id} className="border-b border-border-light hover:bg-surface-bg/70">
                    <td className="px-4 py-3">
                      <div className="font-mono text-[13px] font-semibold text-ink-primary">
                        {b.filename}
                      </div>
                      <div className="font-mono text-xs text-ink-secondary">{b.checksum}</div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {new Date(b.timestamp).toLocaleString('es-MX')}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono">{b.sizeMb} MB</td>
                    <td className="px-4 py-3">
                      <Badge variant="neutral">
                        {b.triggerType === 'manual_demo' ? 'Manual (demo)' : 'Programado (demo)'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="warning">{b.statusLabel}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Solicitar respaldo manual"
        message="En modo demostración esta acción únicamente registra un ejemplo ilustrativo en memoria. Cuando el backend esté activo disparará el respaldo real."
        confirmLabel="Simular solicitud"
        destructive={false}
        onConfirm={() => void backupMutation.mutateAsync()}
      />
    </div>
  );
}
