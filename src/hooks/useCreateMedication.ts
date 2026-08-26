import { createMedication } from "@/api/medications/medications";
import { medicationsQueryKey } from "@/hooks/useMedications";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export function useCreateMedication() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ([data, token]: Parameters<typeof createMedication>) =>
      createMedication(data, token),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: medicationsQueryKey }),
  });
}
