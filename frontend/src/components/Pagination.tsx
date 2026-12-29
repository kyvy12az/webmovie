"use client";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";

export function pageNumber(value: string | null) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 && n <= 2000 ? n : 1;
}
export function Pagination({
  page,
  total,
  openEnded = false,
}: {
  page: number;
  total: number;
  openEnded?: boolean;
}) {
  const path = usePathname(),
    params = useSearchParams();
  if (total <= 1) return null;
  function href(n: number) {
    const next = new URLSearchParams(params);
    next.delete("limit");
    if (n === 1) next.delete("page");
    else next.set("page", String(n));
    return path + (next.size ? "?" + next : "");
  }
  const start = Math.max(1, Math.min(page - 2, total - 4));
  const pages = Array.from({ length: Math.min(5, total) }, (_, i) => start + i);
  return (
    <div className="pagination" role="navigation" aria-label="Phân trang phim">
      <span>
        Trang {page}
        {!openEnded && " / " + total}
      </span>
      {page > 1 ? (
        <Link prefetch={false} href={href(page - 1)} aria-label="Trang trước">
          <ChevronLeft />
        </Link>
      ) : (
        <button disabled aria-label="Trang trước">
          <ChevronLeft />
        </button>
      )}
      {pages.map((n) => (
        <Link
          prefetch={false}
          href={href(n)}
          key={n}
          aria-label={"Trang " + n}
          aria-current={page === n ? "page" : undefined}
        >
          {n}
        </Link>
      ))}
      {page < total ? (
        <Link prefetch={false} href={href(page + 1)} aria-label="Trang sau">
          <ChevronRight />
        </Link>
      ) : (
        <button disabled aria-label="Trang sau">
          <ChevronRight />
        </button>
      )}
    </div>
  );
}
