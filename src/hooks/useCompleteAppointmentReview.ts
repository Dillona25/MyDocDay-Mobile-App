import { completeAppointmentReview } from "@/api/appointments/appointment-reviews";
import { appointmentReviewsQueryKey } from "@/hooks/useAppointmentReviews";
import { careTasksQueryKey } from "@/hooks/useCareTasks";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type CompleteReviewVariables = Parameters<typeof completeAppointmentReview>;

export function useCompleteAppointmentReview() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ([reviewData, token]: CompleteReviewVariables) =>
      completeAppointmentReview(reviewData, token),
    onSuccess: async (_, [reviewData]) => {
      queryClient.setQueriesData(
        { queryKey: appointmentReviewsQueryKey },
        (current: unknown) =>
          Array.isArray(current)
            ? current.filter(
                (review) =>
                  typeof review !== "object" ||
                  review === null ||
                  !("appointmentId" in review) ||
                  review.appointmentId !== reviewData.appointmentId,
              )
            : current,
      );
      await queryClient.invalidateQueries({ queryKey: careTasksQueryKey });
    },
  });
}
