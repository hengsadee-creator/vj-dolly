"use client";

import { useEffect, useRef, useState } from "react";
import { Mail } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/i18n/LanguageContext";

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              theme?: "outline" | "filled_blue" | "filled_black";
              size?: "large" | "medium" | "small";
              shape?: "pill" | "rectangular";
              width?: number;
              text?: "signin_with" | "continue_with";
            }
          ) => void;
        };
      };
    };
  }
}

interface GoogleSignInButtonProps {
  onSuccess?: () => void;
}

export function GoogleSignInButton({ onSuccess }: GoogleSignInButtonProps) {
  const { hasGoogleClientId, signInWithGoogleCredential } = useAuth();
  const { onboarding } = useLanguage();
  const buttonContainerRef = useRef<HTMLDivElement>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim();
    if (!clientId || !buttonContainerRef.current) return;

    let cancelled = false;

    const renderGoogleButton = () => {
      if (cancelled || !buttonContainerRef.current || !window.google?.accounts?.id) {
        return;
      }
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async (response) => {
          if (!response.credential) return;
          const ok = await signInWithGoogleCredential(response.credential);
          if (ok) {
            setErrorMsg(null);
            onSuccess?.();
          } else {
            setErrorMsg("Google Sign-In verification failed. Try again or continue as Guest.");
          }
        },
      });

      buttonContainerRef.current.innerHTML = "";
      window.google.accounts.id.renderButton(buttonContainerRef.current, {
        theme: "filled_black",
        size: "large",
        shape: "pill",
        text: "continue_with",
        width: 300,
      });
    };

    if (window.google?.accounts?.id) {
      renderGoogleButton();
      return () => {
        cancelled = true;
      };
    }

    const existingScript = document.getElementById("google-gis-script");
    if (existingScript) {
      existingScript.addEventListener("load", renderGoogleButton);
      return () => {
        cancelled = true;
        existingScript.removeEventListener("load", renderGoogleButton);
      };
    }

    const script = document.createElement("script");
    script.id = "google-gis-script";
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = renderGoogleButton;
    document.head.appendChild(script);

    return () => {
      cancelled = true;
    };
  }, [onSuccess, signInWithGoogleCredential]);

  if (!hasGoogleClientId) {
    return (
      <div className="rounded-2xl border border-[#ffb6d9]/16 bg-[#14101c]/80 p-3.5 text-center">
        <div className="flex items-center justify-center gap-2 text-xs font-semibold text-[#ffd6e9]">
          <Mail className="h-4 w-4 text-[#ff4d94]" />
          <span>{onboarding.gmailSignInBtn}</span>
        </div>
        <p className="mt-1.5 text-[11px] leading-relaxed text-[#a894a0]">
          {onboarding.gmailSetupNotice}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <div
        ref={buttonContainerRef}
        className="flex min-h-[44px] w-full items-center justify-center"
      />
      {errorMsg && <p className="text-xs text-amber-300">{errorMsg}</p>}
    </div>
  );
}
