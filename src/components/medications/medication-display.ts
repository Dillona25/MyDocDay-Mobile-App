import type {
  MedicationScheduleUiModel,
  MedicationWeekday,
} from "@/types/medication";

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

export function formatMedicationSchedule(schedule: MedicationScheduleUiModel) {
  if (schedule.cadenceType === "as_needed") {
    return "As needed - no scheduled reminders";
  }

  if (schedule.cadenceType === "none") {
    return "No scheduled reminders";
  }

  const times = schedule.reminderTimes.map(formatMedicationTime);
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
  return `Every ${intervalDays} ${intervalDays === 1 ? "day" : "days"}${timeLabel}`;
}
