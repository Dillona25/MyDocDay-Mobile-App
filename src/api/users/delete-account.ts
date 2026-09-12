type DeleteAccountResponse = {
  message: string;
};

type AccountDeletionErrorResponse = {
  code?: string;
  errors?: Record<string, string[]>;
  field?: string;
  message?: string;
};

export class AccountDeletionApiError extends Error {
  code?: string;
  field?: string;
  statusCode: number;

  constructor(
    message: string,
    statusCode: number,
    options?: { code?: string; field?: string },
  ) {
    super(message);
    this.name = "AccountDeletionApiError";
    this.statusCode = statusCode;
    this.code = options?.code;
    this.field = options?.field;
  }
}

export async function deleteUserAccount(password: string, token: string) {
  const response = await fetch(
    `${process.env.EXPO_PUBLIC_API_BASE_URL}/api/users/me`,
    {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ password }),
    },
  );
  const data = await readResponseBody(response);

  if (!response.ok) {
    const validationMessage = Object.values(data.errors ?? {})
      .flat()
      .find(Boolean);

    throw new AccountDeletionApiError(
      validationMessage ?? data.message ?? "Unable to delete your account.",
      response.status,
      { code: data.code, field: data.field },
    );
  }

  return data as DeleteAccountResponse;
}

async function readResponseBody(
  response: Response,
): Promise<AccountDeletionErrorResponse> {
  try {
    const data: unknown = await response.json();
    return data && typeof data === "object"
      ? (data as AccountDeletionErrorResponse)
      : {};
  } catch {
    return {};
  }
}
