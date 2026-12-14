import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SummitPageLoader from "@/components/summit/SummitPageLoader";

type SummitEditionPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: SummitEditionPageProps): Promise<Metadata> {
  const { slug } = await params;
  return {
    title: `SAIEN Summit ${slug} — SAIEN`,
    description: `Programme, intervenants, vidéos et activités de l'édition ${slug} du SAIEN Summit.`,
  };
}

export default async function SummitEditionPage({ params }: SummitEditionPageProps) {
  const { slug } = await params;

  return (
    <>
      <Navbar />
      <main>
        <SummitPageLoader slug={slug} />
      </main>
      <Footer />
    </>
  );
}
