import type {
  AppointmentReview,
  CompleteAppointmentReviewInput,
  CompleteAppointmentReviewResponse,
} from "@/types/appointment-review";

type GetAppointmentReviewsResponse = {
  message: string;
  reviews: AppointmentReview[];
};

type ApiErrorResponse = {
  message?: string;
  errors?: Record<string, string[]>;
};

async function readJsonResponse<T>(response: Response): Promise<T> {
  const responseText = await response.text();

  try {
    return JSON.parse(responseText) as T;
  } catch {
    throw new Error(
      response.ok
        ? "The server returned an invalid response."
        : "Unable to reach the appointment service. Please try again.",
    );
  }
}

export async function getAppointmentReviews(
  token: string,
): Promise<GetAppointmentReviewsResponse> {
  const response = await fetch(
    `${process.env.EXPO_PUBLIC_API_BASE_URL}/api/appointment-reviews`,
    {
      headers: { Authorization: `Bearer ${token}` },
    },
  );
  const data = await readJsonResponse<GetAppointmentReviewsResponse & ApiErrorResponse>(
    response,
  );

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
  const data = await readJsonResponse<
    CompleteAppointmentReviewResponse & ApiErrorResponse
  >(response);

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
