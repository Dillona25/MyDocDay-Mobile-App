import {
  getNotificationPreferences,
  NotificationSettingsApiError,
  updateNotificationPreferences,
} from "@/api/notifications/notification-settings";
import { useAuth } from "@/store/auth/AuthContext";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export const notificationPreferencesQueryKey = [
  "notification-preferences",
] as const;

export function useNotificationPreferences() {
  const { token, user } = useAuth();
  const queryClient = useQueryClient();
  const queryKey = [...notificationPreferencesQueryKey, user?.id];
  const query = useQuery({
    queryKey,
    queryFn: () => getNotificationPreferences(token as string),
    enabled: Boolean(token && user),
    retry: (failureCount, error) =>
      error instanceof NotificationSettingsApiError && error.statusCode < 500
        ? false
        : failureCount < 2,
  });
  const mutation = useMutation({
    mutationFn: (showNotificationDetails: boolean) =>
      updateNotificationPreferences(showNotificationDetails, token as string),
    onSuccess: (preferences) => {
      queryClient.setQueryData(queryKey, preferences);
    },
  });

  return {
    error: query.error instanceof Error ? query.error.message : "",
    isLoading: query.isLoading,
    isUpdating: mutation.isPending,
    preferences: query.data,
    updateDetailsPreference: mutation.mutateAsync,
  };
}
