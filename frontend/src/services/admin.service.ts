import type { Movie, User, Comment } from "@/types";
export function statistics(
  movies: Movie[],
  users: User[],
  comments: Comment[],
) {
  return [
    movies.length,
    users.length,
    movies.reduce((s, m) => s + m.views, 0).toLocaleString("vi"),
    comments.filter((a) => a.status === "Chờ duyệt").length,
  ];
}
