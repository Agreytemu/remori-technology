import { useSyncExternalStore } from "react";
import { apiRequest } from "@/lib/api";
import { clearSession, getSnapshot, setSession, subscribe, type AdminSession } from "@/lib/session";

type LoginResponse = {
  accessToken: string;
  refreshToken: string;
  expiresAt?: string;
  deviceId?: string;
  user: AdminSession["user"];
};

export type LoginInput = {
  phone: string;
  password: string;
  devicePlatform?: string;
};

export function useAuth() {
  const session = useSyncExternalStore(subscribe, getSnapshot, () => null);

  async function login(input: LoginInput): Promise<void> {
    const data = await apiRequest<LoginResponse>("/auth/login", {
      method: "POST",
      anonymous: true,
      body: { ...input, devicePlatform: "web" },
    });
    setSession({
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
      expiresAt: data.expiresAt,
      deviceId: data.deviceId,
      user: data.user,
    });
  }

  async function signOut(): Promise<void> {
    if (session) {
      try {
        await apiRequest("/auth/logout", {
          method: "POST",
          anonymous: true,
          body: { refreshToken: session.refreshToken },
        });
      } catch {
        // Local sign-out must still complete when the server cannot be reached.
      }
    }
    clearSession();
  }

  return { session, isAuthenticated: Boolean(session?.accessToken), login, signOut };
}
