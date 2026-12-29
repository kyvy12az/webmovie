export interface MovieGenre {
  name: string;
}
export interface Country {
  name: string;
}
export interface Actor {
  name: string;
  slug: string;
  image: string;
}
export interface MovieSource {
  url: string;
  quality: string;
}
export type VideoQuality = "HD" | "4K" | "Full HD";
export interface Subtitle {
  url: string;
  label: string;
}
export interface Episode {
  number: number;
  intro: number;
  label?: string;
}
export interface Season {
  number: number;
  episodes: Episode[];
}
export interface Movie {
  slug: string;
  title: string;
  original: string;
  genre: string;
  country: string;
  countryNames?: string[];
  year: number;
  rating: number;
  views: number;
  poster: string;
  cover: string;
  duration: number;
  type: string;
  language: string;
  status: string;
  source: MovieSource;
  seasons: Season[];
  description: string;
  director: string;
  cast: string[];
}
export interface MovieDetail extends Movie {
  subtitles: Subtitle[];

  people?: Actor[];
  servers?: { name: string; episodes: { label: string; url: string }[] }[];
}
export interface Profile {
  id?: string;
  name: string;
  avatar: number;
}
export interface User {
  name: string;
  role: string;
  locked: boolean;
}
export interface Playlist {
  name: string;
  movies: string[];
}
export interface WatchHistory {
  slug: string;
  episode: string;
  time: number;
  duration: number;
  date: number;
}
export interface Comment {
  slug: string;
  text: string;
  status: string;
  spoiler: boolean;
}
export interface Rating {
  slug: string;
  score: number;
}
export interface Notification {
  text: string;
  read: boolean;
}
export interface RoomMember {
  name: string;
  host: boolean;
}
export interface WatchRoom {
  id: string;
  name: string;
  slug: string;
  episode: string;
  private: boolean;
  limit: number;
  control: string;
  members: RoomMember[];
}
export interface ChatMessage {
  from: string;
  text: string;
}
export interface AIMessage extends ChatMessage {
  movies?: string[];
}
export interface ApiResponse<T> {
  data: T;
}
export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  total: number;
}
