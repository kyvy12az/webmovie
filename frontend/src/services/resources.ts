import { movies } from "./movie.service";
import { actors } from "./actor.service";
import { favorites } from "./favorite.service";
import { playlists } from "./playlist.service";
import { history } from "./history.service";
import { users } from "./user.service";
import { comments } from "./comment.service";
import { notifications } from "./notification.service";
import { rooms } from "./watch-party.service";
import { collection } from "./collections";
import type { DB } from "./api-client";
type Resources = {
  [K in keyof DB]: {
    list: () => Promise<DB[K]>;
    replace: (value: DB[K]) => Promise<unknown>;
  };
};
export const resources: Resources = {
  movies,
  actors,
  favorites,
  playlists,
  history,
  users,
  comments,
  notifications,
  rooms,
  ratings: collection("ratings"),
  searches: collection("searches"),
  chats: collection("chats"),
};
