import { live } from "@/services/countries";
import { getFilm } from "@/services/nguonc";
import { get } from "@/services/api-client";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const m = live
    ? await getFilm(slug).catch(() => null)
    : (await get("movies")).find((x) => x.slug === slug);
  return {
    title: m?.title ?? "Phim",
    description: m?.description,
    openGraph: { images: [m?.cover || "/images/0.webp"] },
    alternates: { canonical: "/movie/" + slug },
  };
}
export { default } from "@/features/Detail";
