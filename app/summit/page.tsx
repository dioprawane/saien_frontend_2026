import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SummitPageLoader from "@/components/summit/SummitPageLoader";

export const metadata: Metadata = {
  title: "SAIEN Summit — SAIEN",
  description:
    "SAIEN Summit : « Qui façonne l'IA façonne l'avenir ». Programme, intervenants, vidéos et activités autour de la rencontre de référence de la diaspora sénégalaise de l'IA.",
};

export default function SummitPage() {
  return (
    <>
      <Navbar />
      <main>
        <SummitPageLoader />
      </main>
      <Footer />
    </>
  );
}
