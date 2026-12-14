import { getSnapshot, notifyUnauthorized } from "./session";

const rawBaseUrl = import.meta.env.VITE_API_URL as string | undefined;
export const API_BASE_URL = (rawBaseUrl ?? "").trim().replace(/\/+$/, "");
export const isApiConfigured = API_BASE_URL.length > 0;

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

  constructor(code: string, message: string, status: number, requestId?: string) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.requestId = requestId;
  }
}

export type Page<T> = {
  data: T[];
  meta?: { nextCursor?: string | null };
};

type RequestOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
  anonymous?: boolean;
};

function buildUrl(path: string): string {
  return `${API_BASE_URL}/api/v1${path.startsWith("/") ? path : `/${path}`}`;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  if (!isApiConfigured) {
    throw new ApiError("API_NOT_CONFIGURED", "Weka VITE_API_URL kabla ya kutumia portal.", 0);
  }

  const { body, anonymous, headers, ...rest } = options;
  const session = anonymous ? null : getSnapshot();
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;

  const response = await fetch(buildUrl(path), {
    ...rest,
    headers: {
      ...(isForm ? {} : { "Content-Type": "application/json" }),
      ...(session ? { Authorization: `Bearer ${session.accessToken}` } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
  });

  if (response.status === 204) return undefined as T;

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const errorBody = (payload ?? {}) as ApiErrorBody;
    const code = errorBody.error?.code ?? (response.status === 404 ? "NOT_FOUND" : "REQUEST_FAILED");
    const message = errorBody.error?.message ?? "Ombi halijakamilika. Tafadhali jaribu tena.";
    if (response.status === 401 && !anonymous) notifyUnauthorized();
    throw new ApiError(code, message, response.status, errorBody.error?.requestId);
  }

  const envelope = payload as { data?: T };
  if (envelope && typeof envelope === "object" && "data" in envelope) return envelope.data as T;
  return payload as T;
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return "Hitilafu isiyojulikana.";
}
