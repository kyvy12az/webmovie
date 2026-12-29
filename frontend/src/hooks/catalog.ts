import { useData } from "./data";
import { categories } from "@/services/genre.service";
import { statistics } from "@/services/admin.service";
import { matches } from "@/services/search.service";
export const useMovies = () => useData("movies");
export const useMovieDetail = (slug: string) =>
  useMovies()[0].find((a) => a.slug === slug);
export const useActorDetail = (slug: string) =>
  useData("actors")[0].find((a) => a.slug === slug);
export const useSearchMovies = (q: string) =>
  useMovies()[0].filter((a) => matches(a, q));
export const useTrendingMovies = () =>
  [...useMovies()[0]].sort((a, b) => b.views - a.views).slice(0, 10);
export const useGenres = () => categories(useMovies()[0]).genres;
export const useCountries = () => categories(useMovies()[0]).countries;
export const useFavorites = () => useData("favorites");
export const useWatchHistory = () => useData("history");
export const usePlaylists = () => useData("playlists");
export const useNotifications = () => useData("notifications");
export function useAdminStatistics() {
  return statistics(
    useMovies()[0],
    useData("users")[0],
    useData("comments")[0],
  );
}
