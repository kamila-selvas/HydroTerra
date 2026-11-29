import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  parcelsService,
  type CreateParcelInput,
  type UpdateParcelInput,
} from '@/features/parcels/services/parcelsService';
import { useAuthStore } from '@/shared/stores/useAuthStore';
import type { ParcelAgronomy } from '@/shared/types/domain.types';

export const PARCELS_QUERY_KEY = ['parcels'] as const;

export function useParcelsQuery() {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: [...PARCELS_QUERY_KEY, user?.id ?? 'anonymous', user?.role ?? 'none'],
    queryFn: () => parcelsService.listParcels(user),
    enabled: Boolean(user),
  });
}

export function useParcelHistoryQuery(parcelId: string | null) {
  return useQuery({
    queryKey: ['parcel-history', parcelId],
    queryFn: () => (parcelId ? parcelsService.getParcelHistory(parcelId) : Promise.resolve([])),
    enabled: Boolean(parcelId),
  });
}

export function useCreateParcelMutation() {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  return useMutation({
    mutationFn: (input: CreateParcelInput) => {
      if (!user) throw new Error('Sesión requerida.');
      return parcelsService.createParcel(input, user);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: PARCELS_QUERY_KEY });
    },
  });
}

export function useUpdateParcelMutation() {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  return useMutation({
    mutationFn: ({ parcelId, input }: { parcelId: string; input: UpdateParcelInput }) => {
      if (!user) throw new Error('Sesión requerida.');
      return parcelsService.updateParcel(parcelId, input, user);
    },
    onSuccess: (_, vars) => {
      void queryClient.invalidateQueries({ queryKey: PARCELS_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: ['parcel-history', vars.parcelId] });
    },
  });
}

export function useUpdateAgronomyMutation() {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  return useMutation({
    mutationFn: ({ parcelId, agronomy }: { parcelId: string; agronomy: ParcelAgronomy }) => {
      if (!user) throw new Error('Sesión requerida.');
      return parcelsService.updateAgronomy(parcelId, agronomy, user);
    },
    onSuccess: (_, vars) => {
      void queryClient.invalidateQueries({ queryKey: PARCELS_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: ['parcel-history', vars.parcelId] });
    },
  });
}

export function useDeleteParcelMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (parcelId: string) => parcelsService.deleteParcel(parcelId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: PARCELS_QUERY_KEY });
    },
  });
}

export function useReassignProducerMutation() {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  return useMutation({
    mutationFn: ({ parcelId, producerId }: { parcelId: string; producerId: string }) => {
      if (!user) throw new Error('Sesión requerida.');
      return parcelsService.reassignProducer(parcelId, producerId, user);
    },
    onSuccess: (_, vars) => {
      void queryClient.invalidateQueries({ queryKey: PARCELS_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: ['parcel-history', vars.parcelId] });
    },
  });
}
