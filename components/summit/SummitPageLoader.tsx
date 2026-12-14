"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import SummitPageView, { SummitLoadingState } from "@/components/summit/SummitPageView";
import { getCurrentSummitPage, getSummitPage } from "@/lib/api/summit";
import { DEFAULT_SUMMIT_PAGE, type SummitPageData } from "@/lib/summit-data";

type SummitPageLoaderProps = {
  /** Absent → édition courante. */
  slug?: string;
};

export default function SummitPageLoader({ slug }: SummitPageLoaderProps) {
  const [page, setPage] = useState<SummitPageData | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let isCancelled = false;

    async function load() {
      try {
        const remote = slug ? await getSummitPage(slug) : await getCurrentSummitPage();
        if (!isCancelled) setPage(remote);
      } catch {
        if (isCancelled) return;
        // API indisponible ou aucune édition publiée : contenu par défaut de l'édition 2027.
        if (!slug || slug === DEFAULT_SUMMIT_PAGE.slug) {
          setPage(DEFAULT_SUMMIT_PAGE);
        } else {
          setNotFound(true);
        }
      }
    }

    void load();
    return () => {
      isCancelled = true;
    };
  }, [slug]);

  if (notFound) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 bg-[#fdfef6] px-4 text-center">
        <p className="text-lg font-semibold text-[#0a2e4a]">Cette édition du SAIEN Summit est introuvable.</p>
        <Link href="/summit" className="text-sm font-semibold text-[#0e6f5c] hover:underline">
          Voir l&apos;édition en cours
        </Link>
      </div>
    );
  }

  if (!page) return <SummitLoadingState />;

  return <SummitPageView title={page.title} content={page.content} />;
}
