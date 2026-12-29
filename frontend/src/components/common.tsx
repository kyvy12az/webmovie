"use client";
import { imagePattern } from "@/services/countries";
import Image from "next/image";
import Link from "next/link";
export function HeroArt({
  src,
  active = false,
}: {
  src: string;
  active?: boolean;
}) {
  return (
    <>
      <div className="hero-backdrop" aria-hidden="true">
        <Art src={src} wide hero={active} />
      </div>
      <div className="hero-art">
        <Art src={src} wide hero={active} />
      </div>
    </>
  );
}

export function Art({
  src,
  alt = "",
  hero = false,
  wide = false,
}: {
  src: string;
  alt?: string;
  hero?: boolean;
  wide?: boolean;
}) {
  return (
    <Image
      unoptimized={imagePattern.test(src)}
      src={
        src?.startsWith("/images/") || imagePattern.test(src)
          ? src
          : "/images/0.webp"
      }
      fill
      sizes={hero || wide ? "100vw" : "(max-width:700px) 50vw, 22vw"}
      alt={alt}
      loading={hero ? "eager" : "lazy"}
      fetchPriority={hero ? "high" : undefined}
      className="object-cover"
      onError={(e) => {
        e.currentTarget.srcset = "";
        e.currentTarget.src = "/images/0.webp";
      }}
    />
  );
}
export function Logo() {
  return (
    <Link className="logo" href="/home">
      <svg viewBox="0 0 36 32" width="34" aria-hidden>
        <path
          fill="var(--primary)"
          d="M1 30V2h8l9 10L27 2h8v28H25V17l-7 8-7-8v13Z"
        />
        <path fill="#a31e37" d="M1 2l10 9v6L1 8zm24 15L35 7v7l-10 9z" />
      </svg>
      MoriFlix
    </Link>
  );
}
export function Empty() {
  return (
    <p className="py-10">
      Chưa có nội dung. <Link href="/home">Khám phá phim</Link>
    </p>
  );
}
