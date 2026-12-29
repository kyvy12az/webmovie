import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Profile } from "@/types";
export const useProfileStore = create(
  persist(
    () => ({
      profiles: [
        { name: "Minh", avatar: 16 },
        { name: "An", avatar: 17 },
        { name: "Gia đình", avatar: 4 },
        { name: "Trẻ em", avatar: 13 },
      ] as Profile[],
      index: 0,
    }),
    { name: "mori-profile", skipHydration: true },
  ),
);
export const useAuthStore = create(() => ({ email: "" }));
export const useSettingsStore = create(
  persist(() => ({ auto: true, cc: true, ambient: false, speed: 1 }), {
    name: "mori-settings",
    skipHydration: true,
  }),
);
export const useUIStore = create(() => ({ search: false }));
export const usePlayerStore = create(() => ({ theater: false }));
export const useWatchPartyStore = create(() => ({ chat: true }));
