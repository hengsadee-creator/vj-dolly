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
    id: "dolly-stage-vibe-1",
    title: "Dolly Stage Vibe — Track 01",
    artist: "VJ Dolly • @TOP-1919",
    src: withBasePath("/videos/dolly-reel-1.mp4"),
    cover: PROFILE_CONFIG.heroAssets.primaryPortrait,
    source: "local",
  },
  {
    id: "dolly-midnight-glow-2",
    title: "Midnight Dance Glow — Track 02",
    artist: "VJ Dolly • @naomimouymumu",
    src: withBasePath("/videos/dolly-reel-2.mp4"),
    cover: PROFILE_CONFIG.heroAssets.stagePortrait,
    source: "local",
  },
];

export const DOLLY_MUSIC_TOGGLE_EVENT = "vj-dolly-toggle-music";
export const DOLLY_MUSIC_STATE_EVENT = "vj-dolly-music-state";
