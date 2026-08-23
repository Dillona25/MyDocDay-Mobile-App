export type AppointmentReviewStatus =
  | "pending"
  | "completed"
  | "snoozed"
  | "dismissed";

export type AppointmentReviewOutcome = "held" | "cancelled" | "rescheduled";

export type AppointmentReview = {
  id: number;
  appointmentId: number;
  title: string;
  date: string;
  startTime: string;
  doctorName: string | null;
  appointmentType: "in_person" | "telehealth";
  careMemberId: number | null;
  careMemberName: string | null;
  status: AppointmentReviewStatus;
};

export type AppointmentReviewActionInput = {
  title: string;
  notes?: string;
  dueDate: string;
};

export type CompleteAppointmentReviewInput = {
  appointmentId: number;
  outcome: AppointmentReviewOutcome;
  actions: AppointmentReviewActionInput[];
};

export type CompleteAppointmentReviewResponse = {
  message: string;
  review: {
    id: number;
    appointmentId: number;
    outcome: AppointmentReviewOutcome;
    reviewedAt: string;
    createdTaskIds: number[];
  };
};
