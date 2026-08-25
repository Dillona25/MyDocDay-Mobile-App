import type { CareMemberSummary } from "./provider";

export type MedicationStatus = "active" | "paused" | "completed";

// These are the cadence choices MyDocDay presents to the user. They describe
// only the schedule the user entered and do not represent medical guidance.
export type MedicationCadenceType =
  | "daily"
  | "weekly"
  | "interval"
  | "as_needed"
  | "none";

// Weekdays follow JavaScript's convention: 0 = Sunday through 6 = Saturday.
export type MedicationWeekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

// A screen-friendly representation of one medication's user-defined cadence.
// Daily and weekly schedules may contain multiple reminder times. As-needed
// and no-reminder schedules always use an empty reminderTimes array.
export type MedicationScheduleUiModel = {
  cadenceType: MedicationCadenceType;
  daysOfWeek: MedicationWeekday[];
  intervalDays: number | null;
  reminderTimes: string[];
};

export type MedicationScheduleInput = {
  cadenceType: Exclude<MedicationCadenceType, "none"> | "custom";
  daysOfWeek?: MedicationWeekday[];
  intervalValue: number;
  isEnabled: boolean;
  reminderTime?: string;
};

export type CreateMedicationInput = {
  careMemberId?: number;
  endDate?: string;
  form?: string;
  instructions?: string;
  name: string;
  notes?: string;
  providerId?: number;
  schedules: MedicationScheduleInput[];
  startDate?: string;
  strength?: string;
};

export type UpdateMedicationInput = CreateMedicationInput & {
  medicationId: number;
  status: MedicationStatus;
};

// Shared by medication list cards, detail screens, and add/edit review screens.
// Strength, form, and instructions are stored as user-entered reference text;
// MyDocDay does not verify or recommend any of these values.
export type MedicationUiModel = {
  id: number;
  userId: number;
  careMemberId: number | null;
  careMember: CareMemberSummary | null;
  providerId: number | null;
  providerName: string | null;
  name: string;
  strength: string | null;
  form: string | null;
  instructions: string | null;
  schedule: MedicationScheduleUiModel;
  sourceSchedules: MedicationScheduleInput[];
  startDate: string | null;
  endDate: string | null;
  notes: string | null;
  status: MedicationStatus;
  createdAt: string;
  updatedAt: string;
};
