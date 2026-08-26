const apiBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL?.replace(/\/+$/, "");

export type NotificationPreferences = {
  notificationsEnabled: boolean;
  showNotificationDetails: boolean;
  timezone: string;
};

type NotificationPreferencesResponse = {
  message: string;
  preferences: NotificationPreferences;
};

export class NotificationSettingsApiError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
    readonly code?: string,
  ) {
    super(message);
    this.name = "NotificationSettingsApiError";
  }
}

export async function getNotificationPreferences(
  token: string,
): Promise<NotificationPreferences> {
  const response = await notificationSettingsFetch("GET", token);
  return readPreferencesResponse(response).then((result) => result.preferences);
}

export async function updateNotificationPreferences(
  showNotificationDetails: boolean,
  token: string,
): Promise<NotificationPreferences> {
  const response = await notificationSettingsFetch("PATCH", token, {
    showNotificationDetails,
  });
  return readPreferencesResponse(response).then((result) => result.preferences);
}

async function notificationSettingsFetch(
  method: "GET" | "PATCH",
  token: string,
  body?: unknown,
) {
  if (!apiBaseUrl) {
    throw new NotificationSettingsApiError(
      "The mobile API URL is not configured.",
      0,
      "API_URL_NOT_CONFIGURED",
    );
  }

  return fetch(`${apiBaseUrl}/api/notifications/settings`, {
    method,
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

async function readPreferencesResponse(
  response: Response,
): Promise<NotificationPreferencesResponse> {
  const contentType = response.headers.get("content-type") ?? "";

  if (!contentType.includes("application/json")) {
    throw new NotificationSettingsApiError(
      `The notification settings API returned an invalid response (${response.status}).`,
      response.status,
      "INVALID_API_RESPONSE",
    );
  }

  const data: unknown = await response.json();

  if (!response.ok) {
    const error = isRecord(data) ? data : {};
    throw new NotificationSettingsApiError(
      typeof error.message === "string"
        ? error.message
        : "Unable to update notification settings.",
      response.status,
      typeof error.code === "string" ? error.code : undefined,
    );
  }

  if (
    !isRecord(data) ||
    typeof data.message !== "string" ||
    !isNotificationPreferences(data.preferences)
  ) {
    throw new NotificationSettingsApiError(
      "The notification settings API returned an invalid response.",
      502,
      "INVALID_NOTIFICATION_SETTINGS_RESPONSE",
    );
  }

  return {
    message: data.message,
    preferences: data.preferences,
  };
}

function isNotificationPreferences(
  value: unknown,
): value is NotificationPreferences {
  return (
    isRecord(value) &&
    typeof value.notificationsEnabled === "boolean" &&
    typeof value.showNotificationDetails === "boolean" &&
    typeof value.timezone === "string"
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
