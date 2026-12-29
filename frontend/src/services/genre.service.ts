import { options } from "./search.service";
import type { Movie } from "@/types";
export function categories(movies: Movie[]) {
  return {
    genres: options(movies, "genre"),
    countries: options(movies, "country"),
  };
}
