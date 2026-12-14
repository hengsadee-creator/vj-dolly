export type InAppBrowserId =
  | "tiktok"
  | "instagram"
  | "line"
  | "facebook"
  | "telegram"
  | "wechat"
  | "twitter"
  | "android-webview"
  | null;

export interface InAppBrowserInfo {
  isInAppBrowser: boolean;
  appId: InAppBrowserId;
  appName: string;
  isIOS: boolean;
  isAndroid: boolean;
  pointerCorner: "top-right" | "bottom-right";
}

export function detectInAppBrowser(
  userAgent?: string,
  searchParams?: string
): InAppBrowserInfo {
  const ua =
    userAgent ??
    (typeof navigator !== "undefined" ? navigator.userAgent : "");

  // Optional QA preview override via ?preview_webview=tiktok_ios | tiktok_android | line_ios | ig_ios
  const query =
    searchParams ??
    (typeof window !== "undefined" ? window.location.search : "");
  if (query) {
    const params = new URLSearchParams(query);
    const preview = params.get("preview_webview")?.toLowerCase();
    if (preview === "tiktok_ios") {
      return {
        isInAppBrowser: true,
        appId: "tiktok",
        appName: "TikTok",
        isIOS: true,
        isAndroid: false,
        pointerCorner: "top-right",
      };
    }
    if (preview === "tiktok_android") {
      return {
        isInAppBrowser: true,
        appId: "tiktok",
        appName: "TikTok",
        isIOS: false,
        isAndroid: true,
        pointerCorner: "top-right",
      };
    }
    if (preview === "line_ios") {
      return {
        isInAppBrowser: true,
        appId: "line",
        appName: "LINE",
        isIOS: true,
        isAndroid: false,
        pointerCorner: "bottom-right",
      };
    }
    if (preview === "ig_ios") {
      return {
        isInAppBrowser: true,
        appId: "instagram",
        appName: "Instagram",
        isIOS: true,
        isAndroid: false,
        pointerCorner: "top-right",
      };
    }
  }

  const isIOS = /iPhone|iPad|iPod/i.test(ua);
  const isAndroid = /Android/i.test(ua);

  // 1. TikTok (BytedanceWebview / musical_ly / TikTok / ByteLocale)
  if (/BytedanceWebview|musical_ly|TikTok|ByteLocale|trill_/i.test(ua)) {
    return {
      isInAppBrowser: true,
      appId: "tiktok",
      appName: "TikTok",
      isIOS,
      isAndroid,
      pointerCorner: "top-right",
    };
  }

  // 2. Instagram
  if (/Instagram/i.test(ua)) {
    return {
      isInAppBrowser: true,
      appId: "instagram",
      appName: "Instagram",
      isIOS,
      isAndroid,
      pointerCorner: "top-right",
    };
  }

  // 3. LINE
  if (/Line\//i.test(ua)) {
    return {
      isInAppBrowser: true,
      appId: "line",
      appName: "LINE",
      isIOS,
      isAndroid,
      pointerCorner: isIOS ? "bottom-right" : "top-right",
    };
  }

  // 4. WeChat (must run before Messenger check because MicroMessenger contains "Messenger")
  if (/MicroMessenger/i.test(ua)) {
    return {
      isInAppBrowser: true,
      appId: "wechat",
      appName: "WeChat",
      isIOS,
      isAndroid,
      pointerCorner: "top-right",
    };
  }

  // 5. Facebook / Messenger
  if (/FBAN|FBAV|FB_IAB|FB4A|FBIOS|\bMessenger/i.test(ua)) {
    return {
      isInAppBrowser: true,
      appId: "facebook",
      appName: "Facebook",
      isIOS,
      isAndroid,
      pointerCorner: isIOS ? "bottom-right" : "top-right",
    };
  }

  // 6. Telegram
  if (/Telegram/i.test(ua)) {
    return {
      isInAppBrowser: true,
      appId: "telegram",
      appName: "Telegram",
      isIOS,
      isAndroid,
      pointerCorner: isIOS ? "bottom-right" : "top-right",
    };
  }

  // 7. Twitter / X
  if (/Twitter/i.test(ua)) {
    return {
      isInAppBrowser: true,
      appId: "twitter",
      appName: "X / Twitter",
      isIOS,
      isAndroid,
      pointerCorner: isIOS ? "bottom-right" : "top-right",
    };
  }

  // 8. Generic Android WebView (`; wv)` or `Version/X Chrome/Y` WebView token)
  if (isAndroid && (/;\s*wv\)/i.test(ua) || /\bwv\b/i.test(ua))) {
    return {
      isInAppBrowser: true,
      appId: "android-webview",
      appName: "In-App Browser",
      isIOS: false,
      isAndroid: true,
      pointerCorner: "top-right",
    };
  }

  return {
    isInAppBrowser: false,
    appId: null,
    appName: "",
    isIOS,
    isAndroid,
    pointerCorner: "top-right",
  };
}

/**
 * Builds an Android Chrome Intent URI that breaks out of TikTok/IG/LINE/FB WebViews directly into Google Chrome.
 */
export function buildAndroidChromeIntentUrl(targetPath?: string): string {
  if (typeof window === "undefined") {
    const fallbackPath = targetPath ?? "/call";
    return `intent://vj-dolly.vercel.app${fallbackPath}#Intent;scheme=https;package=com.android.chrome;end`;
  }

  const host = window.location.host;
  const pathname = targetPath ?? window.location.pathname;
  const search = targetPath ? "" : window.location.search;
  const cleanSearch = search.replace(/[?&]preview_webview=[^&]*/g, "");
  const fullHttpsUrl = `https://${host}${pathname}${cleanSearch}`;

  return `intent://${host}${pathname}${cleanSearch}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(
    fullHttpsUrl
  )};end`;
}

export function getShareableCallUrl(targetPath?: string): string {
  if (typeof window === "undefined") {
    return `https://vj-dolly.vercel.app${targetPath ?? "/call"}`;
  }
  const pathname = targetPath ?? window.location.pathname;
  const cleanSearch = (targetPath ? "" : window.location.search).replace(
    /[?&]preview_webview=[^&]*/g,
    ""
  );
  return `${window.location.origin}${pathname}${cleanSearch}`;
}
