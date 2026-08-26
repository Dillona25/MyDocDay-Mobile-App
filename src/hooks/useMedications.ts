import {
  getUserMedications,
  MedicationApiError,
} from "@/api/medications/medications";
import { useAuth } from "@/store/auth/AuthContext";
import { useQuery, useQueryClient } from "@tanstack/react-query";

export const medicationsQueryKey = ["medications"] as const;

export function useMedications() {
  const { token, user } = useAuth();
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: [...medicationsQueryKey, user?.id],
    queryFn: () => getUserMedications(token as string),
    enabled: Boolean(token && user),
    retry: (failureCount, error) =>
      error instanceof MedicationApiError && error.statusCode < 500
        ? false
        : failureCount < 2,
  });

  return {
    error: query.error instanceof Error ? query.error.message : "",
    isLoading: query.isLoading,
    medications: query.data ?? [],
    refreshMedications: () =>
      queryClient.invalidateQueries({ queryKey: medicationsQueryKey }),
  };
}
