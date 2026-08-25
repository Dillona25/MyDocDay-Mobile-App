import { deleteMedication } from "@/api/medications/medications";
import { medicationsQueryKey } from "@/hooks/useMedications";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export function useDeleteMedication() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ([medicationId, token]: Parameters<typeof deleteMedication>) =>
      deleteMedication(medicationId, token),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: medicationsQueryKey }),
  });
}
