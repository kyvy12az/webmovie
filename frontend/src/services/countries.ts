export const countries = new Map([
  ["trung-quoc", "Trung Quốc"],
  ["han-quoc", "Hàn Quốc"],
]);
export const PAGE_SIZE = 30;
export const live = process.env.NEXT_PUBLIC_MOVIE_SOURCE !== "demo";
export function allowed(values: { slug: string }[] | undefined) {
  return !!values?.length && values.every((c) => countries.has(c.slug));
}
export const imagePattern =
  /^https:\/\/(?:team\.)?vsmov\.com\/storage\/images\//;
export const embedPattern =
  /^https:\/\/(?:[a-z0-9-]+\.)*(?:streamvsmov|vsmov)\.com\//i;
