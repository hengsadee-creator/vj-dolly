"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";

export type AuthProviderMode = "google" | "whatsapp" | "wechat" | "guest";

export interface FanUserProfile {
  fanId: string;
  mode: AuthProviderMode;
  name: string;
  bio?: string;
  email?: string;
  phone?: string;
  wechatOpenId?: string;
  picture?: string;
  sub?: string;
  signedInAt: string;
}

export interface ProviderAvailability {
  google: boolean;
  googleOAuth?: boolean;
  whatsapp: boolean;
  wechat: boolean;
  webPush: boolean;
  backendReachable: boolean;
}

const AUTH_STORAGE_KEY = "vj_dolly_fan_auth_v1";
const FAN_ID_STORAGE_KEY = "vj_dolly_device_fan_id_v1";
const ONBOARDING_DONE_KEY = "vj_dolly_onboarding_done_v1";
const AUTH_EVENT = "vj-dolly-auth-change";

function getOrCreateDeviceFanId(): string {
  if (typeof window === "undefined") return "fan_guest";
  try {
    const existing = window.localStorage.getItem(FAN_ID_STORAGE_KEY);
    if (existing && existing.length >= 6) return existing;
    const rand =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID().replaceAll("-", "").slice(0, 14)
        : Math.random().toString(36).slice(2, 14);
    const created = `fan_${rand}`;
    window.localStorage.setItem(FAN_ID_STORAGE_KEY, created);
    return created;
  } catch {
    return "fan_guest_local";
  }
}

function subscribeAuth(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(AUTH_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(AUTH_EVENT, callback);
  };
}

function getAuthRawSnapshot(): string {
  try {
    return window.localStorage.getItem(AUTH_STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

function getOnboardingDoneSnapshot(): boolean {
  try {
    return window.localStorage.getItem(ONBOARDING_DONE_KEY) === "1";
  } catch {
    return false;
  }
}

function subscribeNoop() {
  return () => {};
}

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const parts = token.split(".");
    if (parts.length < 2) return null;
    const base64 = parts[1].replaceAll("-", "+").replaceAll("_", "/");
    const padded = base64.padEnd(
      base64.length + ((4 - (base64.length % 4)) % 4),
      "="
    );
    const jsonStr = decodeURIComponent(
      atob(padded)
        .split("")
        .map((c) => `%${c.charCodeAt(0).toString(16).padStart(2, "0")}`)
        .join("")
    );
    return JSON.parse(jsonStr) as Record<string, unknown>;
  } catch {
    return null;
  }
}

interface AuthContextValue {
  user: FanUserProfile | null;
  effectiveFanId: string;
  isHydrated: boolean;
  onboardingCompleted: boolean;
  hasGoogleClientId: boolean;
  providers: ProviderAvailability;
  signInWithGoogleCredential: (credentialJwt: string) => Promise<boolean>;
  setAuthenticatedUser: (
    profile: Omit<FanUserProfile, "fanId"> & { fanId?: string }
  ) => void;
  updateProfile: (patch: {
    name?: string;
    picture?: string;
    bio?: string;
  }) => void;
  continueAsGuest: () => void;
  signOut: () => void;
  markOnboardingComplete: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const isHydrated = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  );

  const authRaw = useSyncExternalStore(
    subscribeAuth,
    getAuthRawSnapshot,
    () => ""
  );

  const onboardingCompleted = useSyncExternalStore(
    subscribeAuth,
    getOnboardingDoneSnapshot,
    () => true
  );

  const [providers, setProviders] = useState<ProviderAvailability>({
    google: Boolean(process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim()),
    whatsapp: false,
    wechat: false,
    webPush: Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim()),
    backendReachable: false,
  });

  const persistUser = useCallback(
    (
      next:
        | (Omit<FanUserProfile, "fanId"> & { fanId?: string })
        | null
    ) => {
      try {
        if (next) {
          const normalized: FanUserProfile = {
            ...next,
            fanId:
              next.fanId ||
              (next.sub
                ? `g_${next.sub.slice(0, 18)}`
                : next.phone
                  ? `wa_${next.phone.replace(/[^\d]/g, "")}`
                  : next.wechatOpenId
                    ? `wx_${next.wechatOpenId.slice(0, 20)}`
                    : getOrCreateDeviceFanId()),
          };
          window.localStorage.setItem(
            AUTH_STORAGE_KEY,
            JSON.stringify(normalized)
          );
        } else {
          window.localStorage.removeItem(AUTH_STORAGE_KEY);
        }
      } catch {
        // Ignore storage quota errors
      }
      window.dispatchEvent(new Event(AUTH_EVENT));
    },
    []
  );

  const markOnboardingComplete = useCallback(() => {
    try {
      window.localStorage.setItem(ONBOARDING_DONE_KEY, "1");
    } catch {
      // Ignore storage errors
    }
    window.dispatchEvent(new Event(AUTH_EVENT));
  }, []);

  useEffect(() => {
    const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ?? "";
    const isStaticExport = process.env.NEXT_PUBLIC_STATIC_EXPORT === "true";
    if (isStaticExport && !apiBase) return;

    let active = true;
    const syncServerAuth = async () => {
      try {
        const [provRes, meRes] = await Promise.all([
          fetch(`${apiBase}/api/auth/providers`, { cache: "no-store" }),
          fetch(`${apiBase}/api/auth/me`, { cache: "no-store" }),
        ]);

        if (active && provRes.ok) {
          const prov = (await provRes.json()) as {
            google?: boolean;
            googleOAuth?: boolean;
            whatsapp?: boolean;
            wechat?: boolean;
            webPush?: boolean;
          };
          setProviders({
            google: Boolean(prov.google),
            googleOAuth: Boolean(prov.googleOAuth),
            whatsapp: Boolean(prov.whatsapp),
            wechat: Boolean(prov.wechat),
            webPush: Boolean(prov.webPush),
            backendReachable: true,
          });
        }

        if (active && meRes.ok) {
          const meData = (await meRes.json()) as {
            user?: (Omit<FanUserProfile, "fanId"> & { id?: string }) | null;
          };
          if (meData.user && meData.user.mode !== "guest") {
            persistUser({
              ...meData.user,
              fanId: meData.user.id,
            });
            markOnboardingComplete();
          }
        }
      } catch {
        // Static or offline environment
      }
    };

    void syncServerAuth();
    return () => {
      active = false;
    };
  }, [markOnboardingComplete, persistUser]);

  const user = useMemo<FanUserProfile | null>(() => {
    if (!authRaw) return null;
    try {
      const parsed = JSON.parse(authRaw) as Partial<FanUserProfile>;
      if (!parsed || !parsed.mode) return null;
      return {
        fanId: parsed.fanId || getOrCreateDeviceFanId(),
        mode: parsed.mode,
        name: parsed.name || "Dolly's Fan",
        bio: parsed.bio,
        email: parsed.email,
        phone: parsed.phone,
        wechatOpenId: parsed.wechatOpenId,
        picture: parsed.picture,
        sub: parsed.sub,
        signedInAt: parsed.signedInAt || new Date().toISOString(),
      };
    } catch {
      return null;
    }
  }, [authRaw]);

  const effectiveFanId = useMemo(
    () => user?.fanId || (isHydrated ? getOrCreateDeviceFanId() : "fan_guest"),
    [isHydrated, user?.fanId]
  );

  const updateProfile = useCallback(
    (patch: { name?: string; picture?: string; bio?: string }) => {
      const base: FanUserProfile = user ?? {
        fanId: getOrCreateDeviceFanId(),
        mode: "guest",
        name: "Dolly's Fan",
        signedInAt: new Date().toISOString(),
      };
      const nextName =
        patch.name !== undefined
          ? patch.name.trim().slice(0, 48) || base.name
          : base.name;
      const nextPicture =
        patch.picture !== undefined ? patch.picture : base.picture;
      const nextBio =
        patch.bio !== undefined ? patch.bio.slice(0, 160) : base.bio;

      persistUser({
        ...base,
        name: nextName,
        picture: nextPicture,
        bio: nextBio,
      });

      // Persist profile changes to Cloud DB + sync private chat thread for Dolly
      const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ?? "";
      const isStaticExport = process.env.NEXT_PUBLIC_STATIC_EXPORT === "true";
      if (!isStaticExport || apiBase) {
        void fetch(`${apiBase}/api/auth/account`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fanId: base.fanId,
            name: nextName,
            picture: nextPicture,
            bio: nextBio,
          }),
        }).catch(() => {});
      }
    },
    [persistUser, user]
  );

  const signInWithGoogleCredential = useCallback(
    async (credentialJwt: string): Promise<boolean> => {
      const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ?? "";
      const isStaticExport = process.env.NEXT_PUBLIC_STATIC_EXPORT === "true";

      if (!isStaticExport || apiBase) {
        try {
          const res = await fetch(`${apiBase}/api/auth/google`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ credential: credentialJwt }),
          });
          if (res.ok) {
            const data = (await res.json()) as {
              user?: {
                sub: string;
                email: string;
                name: string;
                picture?: string;
              };
            };
            if (data.user?.email) {
              persistUser({
                mode: "google",
                sub: data.user.sub,
                email: data.user.email,
                name: data.user.name,
                picture: data.user.picture,
                signedInAt: new Date().toISOString(),
              });
              return true;
            }
          }
        } catch {
          // Fall through to static JWT decode
        }
      }

      const payload = decodeJwtPayload(credentialJwt);
      if (payload && typeof payload.email === "string") {
        persistUser({
          mode: "google",
          sub: typeof payload.sub === "string" ? payload.sub : undefined,
          email: payload.email,
          name:
            typeof payload.name === "string"
              ? payload.name
              : payload.email.split("@")[0],
          picture:
            typeof payload.picture === "string" ? payload.picture : undefined,
          signedInAt: new Date().toISOString(),
        });
        return true;
      }

      return false;
    },
    [persistUser]
  );

  const continueAsGuest = useCallback(() => {
    persistUser({
      fanId: getOrCreateDeviceFanId(),
      mode: "guest",
      name: "Dolly's Fan",
      signedInAt: new Date().toISOString(),
    });
  }, [persistUser]);

  const signOut = useCallback(() => {
    persistUser(null);
    const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ?? "";
    const isStaticExport = process.env.NEXT_PUBLIC_STATIC_EXPORT === "true";
    if (!isStaticExport || apiBase) {
      void fetch(`${apiBase}/api/auth/me`, { method: "DELETE" }).catch(() => {});
    }
  }, [persistUser]);

  const hasGoogleClientId = Boolean(
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim()
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      effectiveFanId,
      isHydrated,
      onboardingCompleted,
      hasGoogleClientId,
      providers,
      signInWithGoogleCredential,
      setAuthenticatedUser: persistUser,
      updateProfile,
      continueAsGuest,
      signOut,
      markOnboardingComplete,
    }),
    [
      user,
      effectiveFanId,
      isHydrated,
      onboardingCompleted,
      hasGoogleClientId,
      providers,
      signInWithGoogleCredential,
      persistUser,
      updateProfile,
      continueAsGuest,
      signOut,
      markOnboardingComplete,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
