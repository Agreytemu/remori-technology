export type AdminUser = {
  id: string;
  fullName: string;
  phone: string;
  status: string;
  roles: string[];
};

export type AdminSession = {
  accessToken: string;
  refreshToken: string;
  expiresAt?: string;
  deviceId?: string;
  user: AdminUser;
};

const STORAGE_KEY = "vicoba.admin.session.v1";
const UNAUTHORIZED_EVENT = "admin:unauthorized";

let current: AdminSession | null = readStorage();
const listeners = new Set<() => void>();

function readStorage(): AdminSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AdminSession) : null;
  } catch {
    return null;
  }
}

function emit(): void {
  for (const listener of listeners) listener();
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getSnapshot(): AdminSession | null {
  return current;
}

export function setSession(session: AdminSession): void {
  current = session;
  if (typeof window !== "undefined") {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  }
  emit();
}

export function clearSession(): void {
  current = null;
  if (typeof window !== "undefined") window.sessionStorage.removeItem(STORAGE_KEY);
  emit();
}

export function notifyUnauthorized(): void {
  clearSession();
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT));
  }
}

export function onUnauthorized(listener: () => void): () => void {
  if (typeof window === "undefined") return () => undefined;
  window.addEventListener(UNAUTHORIZED_EVENT, listener);
  return () => window.removeEventListener(UNAUTHORIZED_EVENT, listener);
}
