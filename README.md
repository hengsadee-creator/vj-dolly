# VJ Dolly — Official Moments, PWA App & Global Fan Portal

Flagship Official Moments, Installable Cross-Platform Web App (PWA), and Global Fan Portal for **VJ Dolly** (`@naomimouymumu`), Dance VJ Thailand under **@TOP-1919 / top 191** (`@top1919s`).

- **Live Web App (GitHub Pages):** https://hengsadee-creator.github.io/vj-dolly/
- **1-Click Deploy Full Real-Time Server (Vercel — enables 24/7 `/api/live-status` TikTok LIVE detection & live Google Drive sync):**
  https://vercel.com/new/clone?repository-url=https://github.com/hengsadee-creator/vj-dolly

## Key Features

- **Dark Pink Luxury & Cute Design System:** Deep obsidian velvet canvas (`#09090D` → `#121016`), signature rose pink (`#FF4D94`), soft blush (`#FFB6D9`), frosted glass surfaces, ambient drifting pink light orbs, and editorial typography (`IBM Plex Sans Thai`, `Plus Jakarta Sans`, `Playfair Display`, `Syne`).
- **Installable Cross-Platform Web App (PWA):** Works on iPhone (iOS Safari), Android (Chrome/Samsung/Xiaomi/OPPO/Vivo), and Desktop with VJ Dolly app icons, `manifest.webmanifest`, `sw.js` Service Worker, mobile bottom tab bar, and TikTok in-app browser install tips.
- **Phone LIVE Alert Center & Daily `.ics` Alarm:** Granular toggles for **VJ Dolly (`@naomimouymumu`)**, **Room @TOP-1919 / top 191 (`@top1919s`)**, and 15-minute pre-live reminders, real OS/Service Worker notifications, interactive test buttons, and 1-tap recurring phone calendar alarm (`.ics`).
- **7-Language Global i18n & Smart First-Visit Gate:** Full translations for English (`en`), Thai (`th`), Chinese (`zh`), Japanese (`ja`), Korean (`ko`), Vietnamese (`vi`), and Indonesian (`id`) with browser auto-detection and `localStorage` memory.
- **Real-Time Thailand Clock & Auto-Local Schedule Converter:** Ticking `Asia/Bangkok` (`ICT / UTC+7`) clock, countdown to the next `04:00 AM ICT` session, and automatic conversion into every visitor's local timezone.
- **Dual-Hub Links & TikTok Coins Recharge:** Verified personal links (`@naomimouymumu`, `lemon8-app.com/Dolly`, official TikTok Coins recharge link `https://www.tiktok.com/coin?rc=M923HDJA&rie=`) and `@TOP-1919 / top 191` (`@top1919s`).
- **Dynamic Google Drive Photo Pipeline (`/api/drive-images` & `/api/drive-image/[id]`):** Pre-configured with folder ID `1GOC7n_T56_CdzHnSlfUvsWn5wMXSGpbH` and bundled with Dolly's real photos as an instant fallback.

---

## Enabling 24/7 Real-Time TikTok LIVE Detection & Google Drive Auto-Sync (Vercel)

GitHub Pages serves the static installable Web App immediately. To run the backend `/api/live-status` (live TikTok checker every 30s) and `/api/drive-images` (auto-syncing new Google Drive uploads without redeploying):

1. Click **Deploy on Vercel** using this repository (`hengsadee-creator/vj-dolly`) — gives you a short URL like `https://vj-dolly.vercel.app`.
2. Add optional Environment Variables in Vercel Project Settings:
   - `GOOGLE_DRIVE_FOLDER_ID=1GOC7n_T56_CdzHnSlfUvsWn5wMXSGpbH`
   - `GOOGLE_DRIVE_API_KEY=...` *(for public folder)* **OR** `GOOGLE_SERVICE_ACCOUNT_EMAIL` + `GOOGLE_PRIVATE_KEY` *(for private folder)*
   - `DOLLY_LIVE_OVERRIDE=auto` *(or `live_dolly` / `live_room` / `offline` for manual override)*
