import { create } from "zustand";

import type { Profile } from "@/types";
export const useProfileStore = create(() => ({
  profiles: [
    { name: "Minh", avatar: 16 },
    { name: "An", avatar: 17 },
    { name: "Gia đình", avatar: 4 },
    { name: "Trẻ em", avatar: 13 },
  ] as Profile[],
  index: 0,
}));
export const useAuthStore = create(() => ({
  email: "",
  signedIn: false,
  role: "user",
}));
export const useSettingsStore = create(() => ({
  auto: true,
  cc: true,
  ambient: false,
  speed: 1,
}));
export const useUIStore = create(() => ({ search: false }));
export const usePlayerStore = create(() => ({ theater: false }));
export const useWatchPartyStore = create(() => ({ chat: true }));
