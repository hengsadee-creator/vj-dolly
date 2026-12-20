import { PROFILE_CONFIG, withBasePath } from "@/config/profile";

export interface DollyAudioTrack {
  id: string;
  title: string;
  artist: string;
  src: string;
  cover: string;
  source: "google-drive" | "local";
}

export const DOLLY_FLOW_MUSIC_URL =
  "https://www.flowmusic.app/song/b5bf352e-9e2b-4c62-aa1c-34849ff44ef3";

export const DEFAULT_DOLLY_TRACKS: DollyAudioTrack[] = [
  {
    id: "dolly-stage-dance-1",
    title: "TOP-1919 Stage Dance Vibe",
    artist: "VJ Dolly • @TOP-1919",
    src: withBasePath("/videos/dolly-stage-dance.mp4"),
    cover: PROFILE_CONFIG.heroAssets.primaryPortrait,
    source: "local",
  },
  {
    id: "dolly-mvp-queen-2",
    title: "MVP Queen Theme — Dolly",
    artist: "VJ Dolly • @naomimouymumu",
    src: withBasePath("/videos/dolly-welcome.mp4"),
    cover: PROFILE_CONFIG.heroAssets.stagePortrait,
    source: "local",
  },
];

export const DOLLY_MUSIC_TOGGLE_EVENT = "vj-dolly-toggle-music";
export const DOLLY_MUSIC_STATE_EVENT = "vj-dolly-music-state";
