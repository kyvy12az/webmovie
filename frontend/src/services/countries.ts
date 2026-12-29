export const countries = new Map([
  ["trung-quoc", "Trung Quốc"],
  ["han-quoc", "Hàn Quốc"],
  ["nhat-ban", "Nhật Bản"],
]);
export function animationCountry(page: string) {
  return page === "hoathinh3d"
    ? "Trung Quốc"
    : page === "anime"
      ? "Nhật Bản"
      : "";
}
export function isAnimationFrom(
  m: { type: string; country: string; countryNames?: string[] },
  country: string,
) {
  return (
    m.type === "anime" &&
    m.country === country &&
    (!m.countryNames || m.countryNames.every((c) => c === country))
  );
}
export const vsmovCountries = new Set(["trung-quoc", "han-quoc"]);
export const seriesCountries = [...vsmovCountries].map((code) =>
  countries.get(code)!,
);
export function isSeries(movie: {
  type: string;
  country: string;
  countryNames?: string[];
  genre: string;
}) {
  const names = movie.countryNames ?? [movie.country];
  return (
    movie.type === "series" &&
    names.length > 0 &&
    names.every((c) => seriesCountries.includes(c)) &&
    !/hoạt hình|anime|animation/i.test(movie.genre)
  );
}
export const PAGE_SIZE = 30;
export const live = process.env.NEXT_PUBLIC_MOVIE_SOURCE !== "demo";
export function allowed(values: { slug: string }[] | undefined) {
  return !!values?.length && values.every((c) => countries.has(c.slug));
}
export const imagePattern =
  /^https:\/\/(?:(?:team\.)?vsmov\.com\/storage|img\.nguonc\.com)\/images\//;
export const embedPattern =
  /^https:\/\/(?:[a-z0-9-]+\.)*(?:(?:streamvsmov|vsmov)\.com|streamc\.xyz)\//i;
