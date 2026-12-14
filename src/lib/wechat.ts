import { PROFILE_CONFIG } from "@/config/profile";
import { DICTIONARIES } from "@/i18n/dictionaries";
import { listChannelSubscribers } from "./session";

export function getWeChatConfig() {
  const appId = process.env.WECHAT_APP_ID?.trim() ?? "";
  const appSecret = process.env.WECHAT_APP_SECRET?.trim() ?? "";
  const templateId = process.env.WECHAT_LIVE_TEMPLATE_ID?.trim() ?? "";

  return {
    appId,
    appSecret,
    templateId,
    isConfigured: Boolean(appId && appSecret),
  };
}

/**
 * Builds the official WeChat OAuth 2.0 authorization URL:
 * - Inside WeChat in-app browser -> snsapi_userinfo mobile OAuth
 * - Outside WeChat (desktop/mobile browsers) -> WeChat Open Platform QR Connect
 */
export function buildWeChatAuthorizeUrl(options: {
  redirectUri: string;
  state: string;
  isWeChatBrowser: boolean;
}): string | null {
  const cfg = getWeChatConfig();
  if (!cfg.isConfigured) return null;

  const encodedRedirect = encodeURIComponent(options.redirectUri);
  const encodedState = encodeURIComponent(options.state);

  if (options.isWeChatBrowser) {
    return `https://open.weixin.qq.com/connect/oauth2/authorize?appid=${encodeURIComponent(
      cfg.appId
    )}&redirect_uri=${encodedRedirect}&response_type=code&scope=snsapi_userinfo&state=${encodedState}#wechat_redirect`;
  }

  return `https://open.weixin.qq.com/connect/qrconnect?appid=${encodeURIComponent(
    cfg.appId
  )}&redirect_uri=${encodedRedirect}&response_type=code&scope=snsapi_login&state=${encodedState}#wechat_redirect`;
}

export async function exchangeWeChatOAuthCode(code: string): Promise<{
  openid: string;
  nickname: string;
  headimgurl?: string;
} | null> {
  const cfg = getWeChatConfig();
  if (!cfg.isConfigured) return null;

  const tokenRes = await fetch(
    `https://api.weixin.qq.com/sns/oauth2/access_token?appid=${encodeURIComponent(
      cfg.appId
    )}&secret=${encodeURIComponent(cfg.appSecret)}&code=${encodeURIComponent(
      code
    )}&grant_type=authorization_code`,
    { cache: "no-store" }
  );

  if (!tokenRes.ok) return null;
  const tokenData = (await tokenRes.json()) as {
    access_token?: string;
    openid?: string;
    errcode?: number;
  };
  if (!tokenData.access_token || !tokenData.openid) return null;

  const profileRes = await fetch(
    `https://api.weixin.qq.com/sns/userinfo?access_token=${encodeURIComponent(
      tokenData.access_token
    )}&openid=${encodeURIComponent(tokenData.openid)}&lang=zh_CN`,
    { cache: "no-store" }
  );

  if (!profileRes.ok) {
    return {
      openid: tokenData.openid,
      nickname: "WeChat Fan",
    };
  }

  const profile = (await profileRes.json()) as {
    nickname?: string;
    headimgurl?: string;
  };

  return {
    openid: tokenData.openid,
    nickname: profile.nickname || "WeChat Fan",
    headimgurl: profile.headimgurl,
  };
}

async function getWeChatClientAccessToken(): Promise<string | null> {
  const cfg = getWeChatConfig();
  if (!cfg.isConfigured) return null;
  const res = await fetch(
    `https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid=${encodeURIComponent(
      cfg.appId
    )}&secret=${encodeURIComponent(cfg.appSecret)}`,
    { cache: "no-store" }
  );
  if (!res.ok) return null;
  const data = (await res.json()) as { access_token?: string };
  return data.access_token ?? null;
}

export async function broadcastWeChatLiveAlert(
  channel: "dolly" | "room"
): Promise<{ sent: number; failed: number; configured: boolean }> {
  const cfg = getWeChatConfig();
  if (!cfg.isConfigured || !cfg.templateId) {
    return { sent: 0, failed: 0, configured: false };
  }

  const accessToken = await getWeChatClientAccessToken();
  if (!accessToken) {
    return { sent: 0, failed: 0, configured: false };
  }

  const subscribers = await listChannelSubscribers("wechat");
  const targets = subscribers.filter((s) =>
    channel === "dolly" ? s.notifyDolly : s.notifyRoom
  );

  let sent = 0;
  let failed = 0;

  await Promise.all(
    targets.map(async (sub) => {
      const dict = DICTIONARIES[sub.lang] ?? DICTIONARIES["zh-CN"];
      const title =
        channel === "dolly"
          ? dict.pwa.liveToastDollyTitle
          : dict.pwa.liveToastRoomTitle;
      const body =
        channel === "dolly"
          ? dict.pwa.liveToastDollyBody
          : dict.pwa.liveToastRoomBody;
      const liveUrl =
        channel === "dolly"
          ? `https://www.tiktok.com/@${PROFILE_CONFIG.tiktokUsername}/live`
          : `https://www.tiktok.com/@${PROFILE_CONFIG.agencyTiktokUsername}/live`;

      const res = await fetch(
        `https://api.weixin.qq.com/cgi-bin/message/template/send?access_token=${encodeURIComponent(
          accessToken
        )}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            touser: sub.recipientId,
            template_id: cfg.templateId,
            url: liveUrl,
            data: {
              first: { value: title },
              keyword1: {
                value:
                  channel === "dolly"
                    ? "VJ Dolly (@naomimouymumu)"
                    : "TOP-1919 / top 191 (@top1919s)",
              },
              keyword2: { value: new Date().toISOString() },
              remark: { value: body },
            },
          }),
          cache: "no-store",
        }
      );

      if (res.ok) sent += 1;
      else failed += 1;
    })
  );

  return { sent, failed, configured: true };
}
