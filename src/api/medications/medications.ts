import type {
  CreateMedicationInput,
  MedicationCadenceType,
  MedicationScheduleInput,
  MedicationUiModel,
  MedicationWeekday,
  UpdateMedicationInput,
} from "@/types/medication";

const apiBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL?.replace(/\/+$/, "");

type ApiMedicationSchedule = {
  cadenceType: Exclude<MedicationCadenceType, "none"> | "custom";
  daysOfWeek: MedicationWeekday[] | null;
  intervalValue: number;
  isEnabled: boolean;
  reminderTime: string | null;
};

type ApiMedication = Omit<MedicationUiModel, "schedule" | "sourceSchedules"> & {
  schedules: ApiMedicationSchedule[];
};

type MedicationMutationResponse = {
  medication: MedicationUiModel;
  message: string;
};

export class MedicationApiError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
    readonly code?: string,
  ) {
    super(message);
    this.name = "MedicationApiError";
  }
}

export async function getUserMedications(
  token: string,
): Promise<MedicationUiModel[]> {
  const response = await medicationFetch("GET", token);
  const data = await readJsonResponse(response);

  if (!response.ok) {
    throwApiError(data, response.status, "Unable to load medications.");
  }

  if (!isRecord(data) || !Array.isArray(data.medications)) {
    throw new MedicationApiError(
      "The medication API returned an invalid list response.",
      502,
      "INVALID_MEDICATION_RESPONSE",
    );
  }

  return data.medications.map(mapApiMedication);
}

export async function createMedication(
  medicationData: CreateMedicationInput,
  token: string,
): Promise<MedicationMutationResponse> {
  return mutateMedication("POST", medicationData, token, "create");
}

export async function updateMedication(
  medicationData: UpdateMedicationInput,
  token: string,
): Promise<MedicationMutationResponse> {
  return mutateMedication("PATCH", medicationData, token, "update");
}

export async function deleteMedication(
  medicationId: number,
  token: string,
): Promise<{ message: string }> {
  const response = await medicationFetch("DELETE", token, { medicationId });
  const data = await readJsonResponse(response);

  if (!response.ok) {
    throwApiError(data, response.status, "Unable to delete medication.");
  }

  if (!isRecord(data) || typeof data.message !== "string") {
    throw new MedicationApiError(
      "The medication API returned an invalid delete response.",
      502,
      "INVALID_MEDICATION_RESPONSE",
    );
  }

  return { message: data.message };
}

// Converts the aggregated screen model back into the API's schedule-row shape.
export function medicationModelToInput(
  medication: MedicationUiModel,
): CreateMedicationInput {
  const schedule = medication.schedule;
  let schedules: MedicationScheduleInput[] = [];

  if (medication.sourceSchedules.length > 0) {
    schedules = medication.sourceSchedules;
  } else if (schedule.cadenceType === "as_needed") {
    schedules = [
      { cadenceType: "as_needed", intervalValue: 1, isEnabled: true },
    ];
  } else if (schedule.cadenceType !== "none") {
    const cadenceType = schedule.cadenceType;
    schedules = schedule.reminderTimes.map((reminderTime) => ({
      cadenceType,
      ...(cadenceType === "weekly"
        ? { daysOfWeek: schedule.daysOfWeek }
        : {}),
      intervalValue:
        cadenceType === "interval" ? schedule.intervalDays ?? 1 : 1,
      isEnabled: true,
      reminderTime,
    }));
  }

  return {
    ...(medication.careMemberId
      ? { careMemberId: medication.careMemberId }
      : {}),
    ...(medication.endDate ? { endDate: medication.endDate } : {}),
    ...(medication.form ? { form: medication.form } : {}),
    ...(medication.instructions
      ? { instructions: medication.instructions }
      : {}),
    name: medication.name,
    ...(medication.notes ? { notes: medication.notes } : {}),
    ...(medication.providerId ? { providerId: medication.providerId } : {}),
    schedules,
    ...(medication.startDate ? { startDate: medication.startDate } : {}),
    ...(medication.strength ? { strength: medication.strength } : {}),
  };
}

async function mutateMedication(
  method: "POST" | "PATCH",
  medicationData: CreateMedicationInput | UpdateMedicationInput,
  token: string,
  operation: "create" | "update",
): Promise<MedicationMutationResponse> {
  const response = await medicationFetch(method, token, medicationData);
  const data = await readJsonResponse(response);

  if (!response.ok) {
    throwApiError(data, response.status, `Unable to ${operation} medication.`);
  }

  if (
    !isRecord(data) ||
    typeof data.message !== "string" ||
    !isRecord(data.medication)
  ) {
    throw new MedicationApiError(
      `The medication API returned an invalid ${operation} response.`,
      502,
      "INVALID_MEDICATION_RESPONSE",
    );
  }

  return {
    medication: mapApiMedication(data.medication),
    message: data.message,
  };
}

async function medicationFetch(
  method: "GET" | "POST" | "PATCH" | "DELETE",
  token: string,
  body?: unknown,
) {
  if (!apiBaseUrl) {
    throw new MedicationApiError(
      "The mobile API URL is not configured.",
      0,
      "API_URL_NOT_CONFIGURED",
    );
  }

  return fetch(`${apiBaseUrl}/api/medications`, {
    method,
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

async function readJsonResponse(response: Response): Promise<unknown> {
  const contentType = response.headers.get("content-type") ?? "";

  if (!contentType.includes("application/json")) {
    throw new MedicationApiError(
      `The medication API returned an invalid response (${response.status}).`,
      response.status,
      "INVALID_API_RESPONSE",
    );
  }

  return response.json();
}

function throwApiError(
  data: unknown,
  statusCode: number,
  fallbackMessage: string,
): never {
  const error = isRecord(data) ? data : {};
  throw new MedicationApiError(
    typeof error.message === "string" ? error.message : fallbackMessage,
    statusCode,
    typeof error.code === "string" ? error.code : undefined,
  );
}

function mapApiMedication(value: unknown): MedicationUiModel {
  if (!isApiMedication(value)) {
    throw new MedicationApiError(
      "The medication response is missing required mobile fields.",
      502,
      "INVALID_MEDICATION_RESPONSE",
    );
  }

  const schedules = value.schedules;
  const firstSchedule = schedules[0];
  const apiCadence = firstSchedule?.cadenceType;
  const cadenceType: MedicationCadenceType =
    !firstSchedule
      ? "none"
      : apiCadence === "custom"
        ? "daily"
        : apiCadence;

  return {
    ...value,
    schedule: {
      cadenceType,
      daysOfWeek: firstSchedule?.daysOfWeek ?? [],
      intervalDays:
        cadenceType === "interval" ? firstSchedule?.intervalValue ?? 1 : null,
      reminderTimes: schedules
        .filter((schedule) => schedule.isEnabled && schedule.reminderTime)
        .map((schedule) => schedule.reminderTime as string)
        .filter((time, index, times) => times.indexOf(time) === index)
        .sort(),
    },
    sourceSchedules: schedules.map((schedule) => ({
      cadenceType: schedule.cadenceType,
      ...(schedule.daysOfWeek ? { daysOfWeek: schedule.daysOfWeek } : {}),
      intervalValue: schedule.intervalValue,
      isEnabled: schedule.isEnabled,
      ...(schedule.reminderTime
        ? { reminderTime: schedule.reminderTime }
        : {}),
    })),
  };
}

function isApiMedication(value: unknown): value is ApiMedication {
  if (!isRecord(value) || !Array.isArray(value.schedules)) return false;

  return (
    typeof value.id === "number" &&
    typeof value.userId === "number" &&
    typeof value.name === "string" &&
    (value.status === "active" ||
      value.status === "paused" ||
      value.status === "completed") &&
    value.schedules.every(isApiMedicationSchedule)
  );
}

function isApiMedicationSchedule(
  value: unknown,
): value is ApiMedicationSchedule {
  return (
    isRecord(value) &&
    (value.cadenceType === "daily" ||
      value.cadenceType === "weekly" ||
      value.cadenceType === "interval" ||
      value.cadenceType === "as_needed" ||
      value.cadenceType === "custom") &&
    typeof value.intervalValue === "number" &&
    typeof value.isEnabled === "boolean" &&
    (value.daysOfWeek === null || Array.isArray(value.daysOfWeek)) &&
    (value.reminderTime === null || typeof value.reminderTime === "string")
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
