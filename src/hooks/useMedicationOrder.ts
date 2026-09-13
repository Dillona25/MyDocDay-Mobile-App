import { useAuth } from "@/store/auth/AuthContext";
import {
  getMedicationOrder,
  normalizeMedicationOrder,
  saveMedicationOrder,
} from "@/store/medications/medication-order-storage";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";

export const medicationOrderQueryKey = ["medication-order"] as const;

export function useMedicationOrder(availableIds: number[]) {
  const { user } = useAuth();
  const userId = user?.id;
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: [...medicationOrderQueryKey, userId],
    queryFn: () => getMedicationOrder(userId as number),
    enabled: Boolean(userId),
  });
  const order = useMemo(
    () => normalizeMedicationOrder(query.data ?? [], availableIds),
    [availableIds, query.data],
  );

  const persistOrder = useCallback(
    async (nextOrder: number[]) => {
      if (!userId) {
        throw new Error("Sign in to save your medication order.");
      }

      const normalizedOrder = normalizeMedicationOrder(
        nextOrder,
        availableIds,
      );
      await saveMedicationOrder(userId, normalizedOrder);
      queryClient.setQueryData(
        [...medicationOrderQueryKey, userId],
        normalizedOrder,
      );
    },
    [availableIds, queryClient, userId],
  );

  return { isLoading: Boolean(userId) && query.isLoading, order, persistOrder };
}
