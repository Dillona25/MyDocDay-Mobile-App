import { updateMedication } from "@/api/medications/medications";
import { medicationsQueryKey } from "@/hooks/useMedications";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export function useUpdateMedication() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ([data, token]: Parameters<typeof updateMedication>) =>
      updateMedication(data, token),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: medicationsQueryKey }),
  });
}
