"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  buildAndroidChromeIntentUrl,
  detectInAppBrowser,
  getShareableCallUrl,
  type InAppBrowserInfo,
} from "@/lib/in-app-browser";

const SERVER_SNAPSHOT: InAppBrowserInfo = {
  isInAppBrowser: false,
  appId: null,
  appName: "",
  isIOS: false,
  isAndroid: false,
  pointerCorner: "top-right",
};

let cachedKey = "";
let cachedInfo: InAppBrowserInfo = SERVER_SNAPSHOT;

function getClientSnapshot(): InAppBrowserInfo {
  if (typeof window === "undefined") return SERVER_SNAPSHOT;
  const key = `${navigator.userAgent}|${window.location.search}`;
  if (key !== cachedKey) {
    cachedKey = key;
    cachedInfo = detectInAppBrowser(navigator.userAgent, window.location.search);
  }
  return cachedInfo;
}

function subscribeNoop(callback: () => void) {
  window.addEventListener("popstate", callback);
  return () => {
    window.removeEventListener("popstate", callback);
  };
}

export function useInAppBrowserDetector(targetPath?: string) {
  const info = useSyncExternalStore(
    subscribeNoop,
    getClientSnapshot,
    () => SERVER_SNAPSHOT
  );

  const recheck = useCallback((): InAppBrowserInfo => {
    if (typeof window === "undefined") return SERVER_SNAPSHOT;
    return detectInAppBrowser(navigator.userAgent, window.location.search);
  }, []);

  const getChromeIntentUrl = useCallback(
    (overridePath?: string) =>
      buildAndroidChromeIntentUrl(overridePath ?? targetPath),
    [targetPath]
  );

  const getCopyTargetUrl = useCallback(
    (overridePath?: string) => getShareableCallUrl(overridePath ?? targetPath),
    [targetPath]
  );

  const openInAndroidChrome = useCallback(
    (overridePath?: string): boolean => {
      const current = recheck();
      if (!current.isAndroid || typeof window === "undefined") return false;
      const intentUrl = buildAndroidChromeIntentUrl(overridePath ?? targetPath);
      window.location.href = intentUrl;
      return true;
    },
    [recheck, targetPath]
  );

  return {
    ...info,
    chromeIntentUrl: getChromeIntentUrl(),
    copyTargetUrl: getCopyTargetUrl(),
    recheck,
    getChromeIntentUrl,
    getCopyTargetUrl,
    openInAndroidChrome,
  };
}
