import type {
  MovieDetail,
  WatchHistory,
  Comment,
  Rating,
  WatchRoom,
  Playlist,
  AIMessage,
} from "@/types";
export const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replaceAll("đ", "d");
export const slugify = (s: string) =>
  normalize(s)
    .trim()
    .replace(/[^a-z0-9]+/g, "-");
const titles =
  "Chân trời đỏ|Mưa tháng tư|Kiếm khách|Ký ức neon|Chuyến tàu mùa hạ|Hố đen|Khu rừng im lặng|Mật vụ|Hẹn nhau trên đảo|Đại dương xanh|Tuyết đầu mùa|Phố đêm|Quỹ đạo|Pháp sư trẻ|Bí mật London|Cát vàng".split(
    "|",
  );
const english =
  "Red Horizon|April Rain|The Swordsman|Neon Memories|Summer Train|Black Hole|Silent Forest|Agent Zero|Island Date|Blue Ocean|First Snow|Night Streets|Orbit|Young Wizard|London Secrets|Golden Sands".split(
    "|",
  );
const genres =
  "Viễn tưởng|Tình cảm|Hành động|Viễn tưởng|Hoạt hình|Viễn tưởng|Kinh dị|Hành động|Hài hước|Tài liệu|Cổ trang|Hình sự|Viễn tưởng|Phiêu lưu|Trinh thám|Phiêu lưu".split(
    "|",
  );
const countries =
  "Mỹ|Hàn Quốc|Nhật Bản|Trung Quốc|Nhật Bản|Mỹ|Thái Lan|Anh|Việt Nam|Pháp|Trung Quốc|Trung Quốc|Mỹ|Nhật Bản|Anh|Ấn Độ".split(
    "|",
  );
export const actors =
  "Minh Anh|Kim Ji An|Sato Ren|Lin Yue|Aya Mori|Liam Cole|An Mai|Jack Shaw|Quốc Minh|Éva Blanc|Bạch Lâm|Vương Vũ|Tom Lee|Akira Ito|Anna Cole|Ali Noor|Mai Lan|Park Jun|Hạ Vũ|Lê Nam"
    .split("|")
    .map((name, i) => ({
      name,
      slug: slugify(name),
      image:
        i === 0
          ? "/images/16.webp"
          : i === 1
            ? "/images/17.webp"
            : "/images/" +
              [
                3, 1, 2, 10, 3, 7, 8, 7, 11, 14, 10, 11, 12, 2, 14, 15, 8, 1,
                10, 11,
              ][i] +
              ".webp",
    }));
export function seasons(n: number, count: number) {
  return Array.from({ length: n }, (_, j) => ({
    number: j + 1,
    episodes: Array.from({ length: count }, (_, i) => ({
      number: i + 1,
      intro: 5,
    })),
  }));
}
export const movies: MovieDetail[] = Array.from({ length: 64 }, (_, i) => {
  const j = i % 16,
    p = Math.floor(i / 16),
    title = titles[j] + ["", " II", " III", " • Ngoại truyện"][p],
    type = [4, 13].includes(j)
      ? "anime"
      : [1, 10, 11, 6].includes(j)
        ? "series"
        : "movies";
  return {
    slug: slugify(title),
    title,
    original: english[j] + (p ? " " + (p + 1) : ""),
    type,
    country: i === 17 ? "Nhật Bản" : countries[j],
    genre: genres[j],
    year: 2026 - (i % 3) - p,
    rating: i === 0 ? 8.9 : +(9.2 - ((i * 7) % 29) / 10).toFixed(1),
    duration: i === 0 ? 136 : 95 + (i % 23),
    views: 840000 - i * 8723,
    language: i % 3 ? "Vietsub" : "Thuyết minh",
    status:
      i >= 58 ? "Sắp chiếu" : type === "series" ? "Đang chiếu" : "Hoàn tất",
    poster: "/images/" + (j || "horizon") + ".webp",
    cover: "/images/" + j + ".webp",
    source: { url: "/videos/demo.mp4", quality: i % 2 ? "HD" : "4K" },
    subtitles: [{ url: "/subtitles/vi.vtt", label: "Tiếng Việt" }],
    seasons: type === "movies" ? seasons(1, 1) : seasons(2, 8),
    cast: [actors[j].slug, actors[(j + 4) % 20].slug],
    director: actors[(j + 7) % 20].name,
    description: !j
      ? "Một tín hiệu từ rìa hệ Mặt Trời đưa phi hành gia Minh trở lại nơi anh từng mất liên lạc với em gái mười năm trước."
      : [
          "",
          "Hai người bạn cũ gặp lại dưới cơn mưa cuối cùng trước khi khu phố bị phá dỡ.",
          "Một lãng khách phải chọn giữa lời thề và người bạn từng cứu mạng mình.",
          "Giữa thành phố nơi ký ức có thể mua bán, một cô gái đi tìm quá khứ bị đánh cắp.",
          "Chuyến tàu cuối hè đưa hai người bạn về miền biển của thời thơ ấu.",
          "Một đội thám hiểm đi qua ranh giới thời gian.",
          "Một ngọn đèn lạ dẫn lối vào cánh rừng không tiếng động.",
          "Một điệp viên có một đêm để tìm ra kẻ hai mang.",
          "Kỳ nghỉ bất đắc dĩ của hai người xa lạ trên một hòn đảo.",
          "Theo chân đàn cá voi trong hành trình vượt đại dương.",
          "Một bức thư thất lạc hé lộ âm mưu chốn hoàng cung.",
          "Một cảnh sát chìm đối mặt với ông trùm phố cảng.",
          "Từ trạm không gian, một kỹ sư tìm đường quay về Trái Đất.",
          "Cậu học trò nhút nhát phát hiện sức mạnh của mình.",
          "Một thám tử trẻ lần theo dấu vết trong màn sương London.",
          "Một người dẫn đường băng qua biển cát để cứu quê hương.",
        ][j],
  };
});
export const seed = {
  movies,
  actors,
  favorites: movies.slice(1, 13).map((m) => m.slug),
  playlists: [
    "Cuối tuần ở nhà",
    "Phim cho hai người",
    "Đêm không ngủ",
    "Muốn xem",
    "Đi tìm tương lai",
    "Một chút bình yên",
  ].map((name, i) => ({
    name,
    movies: movies.slice(i * 2, i * 2 + 3).map((m) => m.slug),
  })) as Playlist[],
  history: [5, 1, 3, 2, 4, 7, 8, 9].map((j, i) => ({
    slug: movies[j].slug,
    time: 8 + (i % 4) * 5,
    duration: 36,
    episode: "1-1",
    date: Date.now() - Math.floor(i / 4) * 86400000,
  })) as WatchHistory[],
  comments: [
    {
      slug: movies[0].slug,
      text: "Khung cảnh nhật thực thật ấn tượng!",
      status: "Chờ duyệt",
      spoiler: false,
    },
  ] as Comment[],
  ratings: [] as Rating[],
  notifications: [
    "Chân trời đỏ đã có mặt trên MoriFlix",
    "Mưa tháng tư vừa có tập mới",
    "Khám phá những phim nổi bật tuần này",
  ].map((text) => ({ text, read: false })),
  users: actors.map(({ name }, i) => ({
    name,
    role: i ? "Thành viên" : "Quản trị",
    locked: false,
  })),
  rooms: movies.slice(0, 4).map((m, i) => ({
    id: "MORI" + i,
    name: "Cùng xem " + m.title,
    slug: m.slug,
    episode: "1-1",
    limit: 8,
    private: i === 3,
    control: "Mọi người",
    members:
      i === 0
        ? [
            { name: "Minh", host: true },
            { name: "An", host: false },
            { name: "Đạt", host: false },
          ]
        : [{ name: actors[i].name, host: true }],
  })) as WatchRoom[],
  searches: [] as string[],
  chats: [
    [
      { from: "Bạn", text: "Mình muốn xem phim nhẹ nhàng, dưới 2 tiếng." },
      {
        from: "Mori",
        text: "Ba phim này đều dưới 2 tiếng. Nếu thích không khí mùa hè, hãy bắt đầu với Hẹn nhau trên đảo.",
        movies: [movies[1].slug, movies[4].slug, movies[8].slug],
      },
    ],
  ] as AIMessage[][],
};
export type DB = typeof seed;
