import { getSnapshot, notifyUnauthorized, setSession, type AdminSession } from "./session";
import { apiErrorMessage, safeErrorMessage } from "./api-errors";

const rawBaseUrl = import.meta.env.VITE_API_URL as string | undefined;
export const API_BASE_URL = (rawBaseUrl ?? "").trim().replace(/\/+$/, "");
const isLocalDevelopment = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(API_BASE_URL);
const isSecureUrl = /^https:\/\//i.test(API_BASE_URL);
export const isApiConfigured = API_BASE_URL.length > 0 && (isSecureUrl || isLocalDevelopment);

type ApiErrorBody = {
  error?: {
    code?: string;
    message?: string;
    requestId?: string;
  };
};

export class ApiError extends Error {
  code: string;
  status: number;
  requestId?: string;
  diagnosticMessage?: string;

  constructor(
    code: string,
    message: string,
    status: number,
    requestId?: string,
    diagnosticMessage?: string
  ) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.requestId = requestId;
    this.diagnosticMessage = diagnosticMessage;
  }
}

export type Page<T> = {
  data: T[];
  meta?: { nextCursor?: string | null };
};

type RequestOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
  anonymous?: boolean;
  responseType?: "json" | "blob";
};

function buildUrl(path: string): string {
  return `${API_BASE_URL}/api/v1${path.startsWith("/") ? path : `/${path}`}`;
}

let refreshInFlight: Promise<AdminSession | null> | null = null;

async function refreshSession(): Promise<AdminSession | null> {
  const session = getSnapshot();
  if (!session?.refreshToken) return null;

  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
    try {
      const response = await fetch(buildUrl("/auth/refresh"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken: session.refreshToken }),
      });
      const payload = (await response.json().catch(() => null)) as
        | { data?: { accessToken: string; refreshToken: string; expiresAt?: string; deviceId?: string } }
        | null;
      if (!response.ok || !payload?.data?.accessToken || !payload.data.refreshToken) return null;

      const refreshed: AdminSession = {
        accessToken: payload.data.accessToken,
        refreshToken: payload.data.refreshToken,
        expiresAt: payload.data.expiresAt,
        deviceId: payload.data.deviceId ?? session.deviceId,
        user: session.user,
      };
      setSession(refreshed);
      return refreshed;
    } catch {
      return null;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  if (!isApiConfigured) {
    throw new ApiError("API_NOT_CONFIGURED", "Weka VITE_API_URL kabla ya kutumia portal.", 0);
  }

  const { body, anonymous, headers, responseType = "json", ...rest } = options;
  const session = anonymous ? null : getSnapshot();
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;

  let response = await fetch(buildUrl(path), {
    ...rest,
    cache: "no-store",
    headers: {
      ...(isForm ? {} : { "Content-Type": "application/json" }),
      ...(session ? { Authorization: `Bearer ${session.accessToken}` } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
  });

  if (response.status === 401 && !anonymous) {
    const refreshed = await refreshSession();
    if (refreshed) {
      response = await fetch(buildUrl(path), {
        ...rest,
        cache: "no-store",
        headers: {
          ...(isForm ? {} : { "Content-Type": "application/json" }),
          Authorization: `Bearer ${refreshed.accessToken}`,
          ...headers,
        },
        body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
      });
    } else {
      notifyUnauthorized();
    }
  }

  if (response.status === 204) return undefined as T;

  if (responseType === "blob") {
    if (!response.ok) {
      const errorBody = (await response.json().catch(() => null)) as ApiErrorBody | null;
      if (response.status === 401) notifyUnauthorized();
      const code = errorBody?.error?.code ?? "REQUEST_FAILED";
      const serverMessage = errorBody?.error?.message;
      throw new ApiError(
        code,
        apiErrorMessage(code, response.status, serverMessage),
        response.status,
        errorBody?.error?.requestId,
        serverMessage
      );
    }
    return (await response.blob()) as T;
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const errorBody = (payload ?? {}) as ApiErrorBody;
    const code = errorBody.error?.code ?? (response.status === 404 ? "NOT_FOUND" : "REQUEST_FAILED");
    const serverMessage = errorBody.error?.message;
    const message = apiErrorMessage(code, response.status, serverMessage);
    if (response.status === 401 && !anonymous) notifyUnauthorized();
    throw new ApiError(code, message, response.status, errorBody.error?.requestId, serverMessage);
  }

  const envelope = payload as { data?: T };
  if (envelope && typeof envelope === "object" && "data" in envelope) return envelope.data as T;
  return payload as T;
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  return safeErrorMessage(error);
}
