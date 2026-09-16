import type { Provider } from "@/types/provider";

export function getAdjacentVisitWindowDate(
  provider: Provider | undefined,
  appointmentDate: string,
  existingWindowDate: string | null | undefined,
  careMemberId: string,
): string | null {
  if (appointmentDate.slice(0, 10) < formatDateForApi(new Date())) return null;

  const selectedSchedule = provider?.visitSchedules.find(
    (schedule) =>
      schedule.careMemberId ===
        (careMemberId === "self" ? null : Number(careMemberId)) &&
      schedule.isEnabled,
  );

  if (!selectedSchedule) return null;

  if (
    existingWindowDate &&
    areAdjacentCalendarMonths(appointmentDate, existingWindowDate)
  ) {
    return existingWindowDate;
  }

  if (
    selectedSchedule.nextVisitDueDate &&
    areAdjacentCalendarMonths(
      appointmentDate,
      selectedSchedule.nextVisitDueDate,
    )
  ) {
    return selectedSchedule.nextVisitDueDate;
  }

  const [appointmentYear] = appointmentDate.slice(0, 7).split("-").map(Number);
  const adjacentWindows = selectedSchedule.annualMonths.flatMap((month) =>
    [appointmentYear - 1, appointmentYear, appointmentYear + 1]
      .map((year) => `${year}-${String(month).padStart(2, "0")}-15`)
      .filter((date) => areAdjacentCalendarMonths(appointmentDate, date)),
  );

  return adjacentWindows.length === 1 ? adjacentWindows[0] : null;
}

export function formatVisitWindowMonth(date: string): string {
  const [year, month] = date.slice(0, 7).split("-").map(Number);

  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, 1)));
}

function areAdjacentCalendarMonths(left: string, right: string): boolean {
  const [leftYear, leftMonth] = left.slice(0, 7).split("-").map(Number);
  const [rightYear, rightMonth] = right.slice(0, 7).split("-").map(Number);

  if (!leftYear || !leftMonth || !rightYear || !rightMonth) return false;

  return Math.abs(leftYear * 12 + leftMonth - (rightYear * 12 + rightMonth)) === 1;
}

function formatDateForApi(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
