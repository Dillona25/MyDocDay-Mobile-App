import type {
  AppointmentReview,
  CompleteAppointmentReviewInput,
  CompleteAppointmentReviewResponse,
} from "@/types/appointment-review";

type GetAppointmentReviewsResponse = {
  message: string;
  reviews: AppointmentReview[];
};

export async function getAppointmentReviews(
  token: string,
): Promise<GetAppointmentReviewsResponse> {
  const response = await fetch(
    `${process.env.EXPO_PUBLIC_API_BASE_URL}/api/appointment-reviews`,
    {
      headers: { Authorization: `Bearer ${token}` },
    },
  );
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message ?? "Unable to load appointment reviews");
  }

  return data;
}

export async function completeAppointmentReview(
  reviewData: CompleteAppointmentReviewInput,
  token: string,
): Promise<CompleteAppointmentReviewResponse> {
  const response = await fetch(
    `${process.env.EXPO_PUBLIC_API_BASE_URL}/api/appointment-reviews`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(reviewData),
    },
  );
  const data = await response.json();

  if (!response.ok) {
    const validationMessage = Object.values(
      (data.errors ?? {}) as Record<string, string[]>,
    )
      .flat()
      .find(Boolean);
    throw new Error(
      validationMessage ?? data.message ?? "Unable to complete review",
    );
  }

  return data;
}
