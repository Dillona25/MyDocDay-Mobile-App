import { getAppointmentReviews } from "@/api/appointments/appointment-reviews";
import { useAuth } from "@/store/auth/AuthContext";
import { useQuery } from "@tanstack/react-query";

export const appointmentReviewsQueryKey = ["appointment-reviews"] as const;

export function useAppointmentReviews() {
  const { token, user } = useAuth();
  const query = useQuery({
    queryKey: [...appointmentReviewsQueryKey, user?.id],
    queryFn: async () => {
      if (!token) return [];
      const data = await getAppointmentReviews(token);
      return data.reviews;
    },
    enabled: Boolean(token && user),
  });

  return {
    reviews: query.data ?? [],
    isLoading: query.isLoading,
    error: query.error instanceof Error ? query.error.message : "",
  };
}
