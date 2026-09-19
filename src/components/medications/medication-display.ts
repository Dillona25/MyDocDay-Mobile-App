import type {
  MedicationScheduleUiModel,
  MedicationUiModel,
  MedicationWeekday,
} from "@/types/medication";
import { showNotificationsUi } from "@/config/launch-features";

const millisecondsPerDay = 24 * 60 * 60 * 1000;

// Uses local calendar days so a date-only end date does not shift with timezone or DST.
export function getMedicationEndDateNotice(
  medication: Pick<MedicationUiModel, "endDate" | "status">,
  today = new Date(),
): string | null {
  if (medication.status !== "active" || !medication.endDate) return null;

  const [year, month, day] = medication.endDate.slice(0, 10).split("-").map(Number);
  if (!year || !month || !day) return null;

  const daysUntilEnd = Math.round(
    (Date.UTC(year, month - 1, day) -
      Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) /
      millisecondsPerDay,
  );

  if (daysUntilEnd > 2) return null;
  if (daysUntilEnd < 0) return "End date passed";
  if (daysUntilEnd === 0) return "End date today";
  if (daysUntilEnd === 1) return "End date tomorrow";
  return "End date in 2 days";
}

const weekdayLabels: Record<MedicationWeekday, string> = {
  0: "Sundays",
  1: "Mondays",
  2: "Tuesdays",
  3: "Wednesdays",
  4: "Thursdays",
  5: "Fridays",
  6: "Saturdays",
};

export function formatMedicationTime(time: string) {
  const [hours, minutes] = time.split(":").map(Number);

  if (Number.isNaN(hours) || Number.isNaN(minutes)) {
    return time;
  }

  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(2000, 0, 1, hours, minutes));
}

function joinReadableList(values: string[]) {
  if (values.length < 2) return values[0] ?? "";
  if (values.length === 2) return `${values[0]} and ${values[1]}`;

  return `${values.slice(0, -1).join(", ")}, and ${values.at(-1)}`;
}

function formatMedicationDate(dateValue: string) {
  const [year, month, day] = dateValue.slice(0, 10).split("-").map(Number);

  if (!year || !month || !day) return dateValue;

  return new Intl.DateTimeFormat(undefined, {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date(year, month - 1, day));
}

export function formatMedicationSchedule(
  schedule: MedicationScheduleUiModel,
  startDate?: string | null,
) {
  if (schedule.cadenceType === "as_needed") {
    return showNotificationsUi
      ? "As needed - no scheduled reminders"
      : "As needed";
  }

  if (schedule.cadenceType === "none") {
    return showNotificationsUi ? "No scheduled reminders" : "No set schedule";
  }

  const times = showNotificationsUi
    ? schedule.reminderTimes.map(formatMedicationTime)
    : [];
  const timeLabel = times.length > 0 ? ` at ${joinReadableList(times)}` : "";

  if (schedule.cadenceType === "daily") {
    return `Every day${timeLabel}`;
  }

  if (schedule.cadenceType === "weekly") {
    const days = schedule.daysOfWeek.map((day) => weekdayLabels[day]);
    return `${joinReadableList(days) || "Specific weekdays"}${timeLabel}`;
  }

  if (schedule.intervalDays === null) {
    return `Every chosen number of days${timeLabel}`;
  }

  const intervalDays = schedule.intervalDays;
  const startLabel = startDate
    ? ` beginning ${formatMedicationDate(startDate)}`
    : "";

  return `Every ${intervalDays} ${intervalDays === 1 ? "day" : "days"}${startLabel}${timeLabel}`;
}
