import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  CheckCircle2,
  Gem,
  HeartHandshake,
  Pin,
  Sparkles,
  Trophy,
  type LucideIcon,
} from "lucide-react";

const MEMBER_CATEGORIES: Array<{
  title: string;
  icon: LucideIcon;
  iconClassName: string;
  description: string;
  points: string[];
  notice: string;
  cta: string;
  href: string;
  primary?: boolean;
}> = [
  {
    title: "Membre Actif",
    icon: Sparkles,
    iconClassName: "text-amber-500",
    description:
      "Participe aux activités, projets et instances de décision de l'association.",
    points: [
      "Participer aux activités, projets et instances de décision",
      "Droit de vote en Assemblée Générale",
      "Pouvoir être candidat ou occuper un poste au Bureau",
      "Statut fondé sur l'implication effective et le travail bénévole, et non sur l'achat d'une carte",
    ],
    notice:
      "Carte privilèges facultative : 10 € (diaspora) / 1 000 CFA (Sénégal) - réductions partenaires, événements VIP, carte nominative, etc.",
    cta: "Devenir membre actif",
    href: "/rejoindre",
    primary: true,
  },
  {
    title: "Membre Adhérent",
    icon: HeartHandshake,
    iconClassName: "text-brand-green",
    description: "Soutient l'association par sa présence ou son intérêt.",
    points: [
      "Adhésion de base sans achat de carte obligatoire",
      "Droit de vote selon les conditions d'ancienneté fixées par l'Assemblée Générale",
    ],
    notice:
      "Carte privilèges ou contribution volontaire facultative, selon les modalités de l'Article 7.",
    cta: "Devenir membre adhérent",
    href: "/rejoindre",
  },
  {
    title: "Membre Bienfaiteur",
    icon: Gem,
    iconClassName: "text-cyan-500",
    description: "Contributeur apportant un soutien financier exceptionnel à l'association.",
    points: [
      "Verse un droit d'entrée et/ou un soutien libre",
      "Peut être invité aux réunions",
      "Sans droit de vote, sauf décision du Conseil d'Administration",
    ],
    notice: "Droit d'entrée et/ou soutien libre (carte de membre / soutien libre).",
    cta: "Devenir bienfaiteur",
    href: "/rejoindre",
  },
  {
    title: "Membre d'Honneur",
    icon: Trophy,
    iconClassName: "text-amber-500",
    description: "Distingué pour services rendus ou actions exceptionnelles.",
    points: [
      "Dispensé de cotisation",
      "Assiste aux Assemblées Générales avec voix consultative",
      "Proposé par le Conseil d'Administration et validé par l'Assemblée Générale",
    ],
    notice: "Sur proposition du CA, validée par l'AG.",
    cta: "Recommander un membre d'honneur",
    href: "/contact",
  },
];export default function ReseauCTA() {
  return (
    <section
      className="bg-white py-20 lg:py-24"
      aria-labelledby="reseau-cta-heading"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-8 items-start">
          <div className="rounded-3xl border border-slate-200 bg-brand-surface px-6 py-7 sm:px-8 sm:py-9">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-green mb-3">
              Rejoindre la communauté
            </p>

            <h2
              id="reseau-cta-heading"
              className="text-3xl sm:text-4xl font-extrabold leading-tight text-[#123a5f]"
            >
              Quatre catégories de membres
            </h2>

            <p className="mt-4 text-slate-600 text-sm sm:text-base leading-relaxed max-w-3xl">
              Selon votre profil et votre engagement, vous pouvez rejoindre
              l&apos;association dans l&apos;une des catégories suivantes (Article 5 des statuts).
            </p>

            <div className="mt-8 space-y-7">
              {MEMBER_CATEGORIES.map((category) => {
                const Icon = category.icon;

                return (
                  <article
                    key={category.title}
                    className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
                  >
                    <h3 className="inline-flex items-center gap-2 text-lg sm:text-xl font-bold text-[#123a5f]">
                      <Icon className={`h-5 w-5 ${category.iconClassName}`} aria-hidden="true" />
                      {category.title}
                    </h3>
                    <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
                      {category.description}
                    </p>

                    <ul className="mt-4 space-y-2.5">
                      {category.points.map((point) => (
                        <li key={point} className="flex items-start gap-2 text-sm text-slate-600">
                          <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0 text-brand-green" aria-hidden="true" />
                          {point}
                        </li>
                      ))}
                    </ul>

                    <p className="mt-4 flex items-start gap-2 text-sm font-medium text-slate-600">
                      <Pin className="h-4 w-4 mt-0.5 shrink-0 text-brand-green" aria-hidden="true" />
                      {category.notice}
                    </p>

                    <div className="mt-5">
                      <Link
                        href={category.href}
                        className={
                          category.primary
                            ? "inline-flex items-center gap-2 rounded-xl bg-brand-green hover:bg-brand-green-hover px-4 py-2.5 text-sm font-semibold text-white transition-colors"
                            : "inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white hover:border-brand-green-soft-strong hover:text-brand-green-hover px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors"
                        }
                      >
                        {category.cta}
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </div>
                  </article>
                );
              })}

              <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                Chaque catégorie de membre fait l&apos;objet de dispositions précisant ses droits,
                devoirs et modalités de participation à la vie associative (Article 3 du règlement
                intérieur).
              </p>
            </div>
          </div>
          <aside className="lg:sticky lg:top-24">
            <div className="relative w-full aspect-[730/510] rounded-3xl overflow-hidden border border-slate-200 shadow-[0_28px_48px_-34px_rgba(15,23,42,0.8)]">
              <Image
                src="/saien_rejoindre_illustration.svg"
                alt="Illustration pour rejoindre la communauté SAIEN"
                fill
                className="object-cover scale-[1.03]"
                unoptimized
              />
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}

