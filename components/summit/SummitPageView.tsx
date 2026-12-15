"use client";

import { type FormEvent, type ReactNode, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Handshake,
  Lightbulb,
  Linkedin,
  Loader2,
  Mail,
  MapPin,
  Megaphone,
  PlayCircle,
  Rocket,
  Target,
  Trophy,
} from "lucide-react";
import { subscribeToNewsletter } from "@/lib/api/newsletter";
import { getApiErrorMessage } from "@/lib/api/errors";
import { summitFont } from "@/components/summit/summit-font";
import {
  SUMMIT_ACTIVITY_STATUSES,
  SUMMIT_PHASES,
  getSummitCurrentPhase,
  getSummitVideoEmbed,
  type SummitContent,
  type SummitPhase,
  type SummitProgrammeItem,
  type SummitVideo,
} from "@/lib/summit-data";

type SummitPageViewProps = {
  title: string;
  content: SummitContent;
  isPreview?: boolean;
};

// Visuels utilisés tant qu'aucune image n'est renseignée dans l'admin.
const DEFAULT_SLIDES = ["/rejoindre-le-noeud.webp", "/event-1.png", "/event-3.png"];
const SPEAKER_PLACEHOLDER = "/summit/speaker-placeholder.webp";
const SLIDE_DURATION_MS = 6_000;
const OBJECTIVE_ICONS = [Target, Lightbulb, Rocket, Handshake];
const OUTLINED_NUMBER = "text-transparent [-webkit-text-stroke:2px_#fdb913]";
const OUTLINED_NUMBER_MUTED = "text-transparent [-webkit-text-stroke:1.5px_#d6dbe6]";

const initialsOf = (name: string) =>
  name
    .replace(/^(S\. ?E\. ?M\.|Dr|Pr|Mme|M\.)\s+/i, "")
    .split(/\s+/)
    .filter(Boolean)
    .map((chunk) => chunk[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

const pad = (value: number) => String(value).padStart(2, "0");
const isExternal = (href: string) => /^https?:\/\//.test(href);

// Horloge à la seconde, lue uniquement côté client (null au rendu serveur → pas de décalage d'hydratation).
const subscribeSecond = (onChange: () => void) => {
  const timer = window.setInterval(onChange, 1_000);
  return () => window.clearInterval(timer);
};
const getSecondSnapshot = () => Math.floor(Date.now() / 1_000) * 1_000;
const getServerSnapshot = () => null;

function useNow() {
  return useSyncExternalStore(subscribeSecond, getSecondSnapshot, getServerSnapshot);
}

function getCountdown(startsAt: string, now: number | null) {
  const start = new Date(startsAt);
  if (now === null || Number.isNaN(start.getTime())) return null;
  const diff = start.getTime() - now;
  if (diff <= 0) return null;
  const seconds = Math.floor(diff / 1_000);
  return {
    days: Math.floor(seconds / 86_400),
    hours: Math.floor((seconds % 86_400) / 3_600),
    minutes: Math.floor((seconds % 3_600) / 60),
    seconds: seconds % 60,
  };
}

/** « SAIEN Summit 2027 » → première ligne « SAIEN », seconde ligne (en jaune) « Summit 2027 ». */
function splitTitle(title: string) {
  const words = title.trim().split(/\s+/).filter(Boolean);
  if (words.length < 2) return { first: title.trim(), second: "" };
  const firstCount = /^\d{4}$/.test(words[words.length - 1]) && words.length > 2 ? words.length - 2 : 1;
  return { first: words.slice(0, firstCount).join(" "), second: words.slice(firstCount).join(" ") };
}

function groupProgramme(items: SummitProgrammeItem[]) {
  const groups: { block: string; items: SummitProgrammeItem[] }[] = [];
  for (const item of items) {
    const last = groups[groups.length - 1];
    if (last && last.block === item.block) {
      last.items.push(item);
    } else {
      groups.push({ block: item.block, items: [item] });
    }
  }
  return groups;
}

/** Plage horaire d'un bloc : début du premier créneau → fin du dernier. */
function blockTimeRange(items: SummitProgrammeItem[]) {
  const first = items[0]?.time.split(/[–-]/)[0]?.trim();
  const lastParts = items[items.length - 1]?.time.split(/[–-]/);
  const last = lastParts?.[lastParts.length - 1]?.trim();
  if (first && last && first !== last) return `${first} – ${last}`;
  return first ?? "";
}

/** « Matinée · Présentations » → { label: « Matinée », title: « Présentations » }. */
function splitBlock(block: string) {
  const [label, ...rest] = block.split("·").map((part) => part.trim());
  return rest.length > 0 ? { label, title: rest.join(" · ") } : { label: "", title: label };
}

function deriveKeyFigures(content: SummitContent) {
  if (content.keyFigures.length > 0) return content.keyFigures;

  const participants = content.participants.match(/\d+/)?.[0];
  return [
    participants && { value: `${participants}+`, label: "Participants attendus" },
    content.speakers.length > 0 && { value: String(content.speakers.length), label: "Intervenants" },
    content.programme.length > 0 && { value: String(content.programme.length), label: "Séquences au programme" },
    { value: "1", label: "Journée d'échanges" },
  ].filter((figure): figure is { value: string; label: string } => Boolean(figure));
}

/** Sépare la valeur d'un chiffre clé de son suffixe (« 50+ » → « 50 » + « + »). */
const splitFigure = (value: string) => {
  const match = value.match(/^(.*?)([+%]+)$/);
  return match ? { number: match[1], suffix: match[2] } : { number: value, suffix: "" };
};

const COUNT_UP_DURATION_MS = 1_800;

/** Compte de 0 jusqu'à la valeur quand l'élément devient visible (valeurs non numériques affichées telles quelles). */
function CountUp({ value }: { value: string }) {
  const target = Number(value.replace(/[\s\u202f]/g, "").replace(",", "."));
  const animatable = value.trim() !== "" && Number.isFinite(target) && Number.isInteger(target);
  const [display, setDisplay] = useState(animatable ? 0 : null);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!animatable || !ref.current) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let frame = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const start = performance.now();
        const tick = (time: number) => {
          const progress = reduceMotion ? 1 : Math.min((time - start) / COUNT_UP_DURATION_MS, 1);
          const eased = 1 - Math.pow(1 - progress, 3);
          setDisplay(Math.round(target * eased));
          if (progress < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      },
      { threshold: 0.4 },
    );
    observer.observe(ref.current);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [animatable, target]);

  return (
    <span ref={ref} className="tabular-nums">
      {display === null ? value : display.toLocaleString("fr-FR")}
    </span>
  );
}

function Eyebrow({ children, tone = "light", align = "center" }: { children: ReactNode; tone?: "light" | "dark"; align?: "left" | "center" }) {
  return (
    <p
      className={`flex items-center gap-3 text-xs font-bold uppercase tracking-[0.22em] ${
        align === "center" ? "justify-center" : ""
      } ${tone === "dark" ? "text-[#fdb913]" : "text-[#0b1f4d]"}`}
    >
      <span className="flex gap-0.5" aria-hidden="true">
        <span className="h-[3px] w-3 rounded-full bg-[#fdb913]" />
        <span className={`h-[3px] w-4 rounded-full ${tone === "dark" ? "bg-white" : "bg-[#0b1f4d]"}`} />
      </span>
      {children}
    </p>
  );
}

function SectionHeading({
  eyebrow,
  title,
  highlight,
  description,
  id,
  tone = "light",
  align = "center",
}: {
  eyebrow: string;
  title: string;
  highlight?: string;
  description?: string;
  id: string;
  tone?: "light" | "dark";
  align?: "left" | "center";
}) {
  const dark = tone === "dark";
  return (
    <div className={`mb-12 ${align === "center" ? "mx-auto max-w-3xl text-center" : "max-w-xl"}`}>
      <Eyebrow tone={tone} align={align}>
        {eyebrow}
      </Eyebrow>
      <h2
        id={id}
        className={`mt-4 text-4xl font-black uppercase leading-[1.05] tracking-tight sm:text-5xl ${
          dark ? "text-white" : "text-[#0b1f4d]"
        }`}
      >
        {title}
        {highlight && <span className="text-[#fdb913]"> {highlight}</span>}
      </h2>
      {description && (
        <p className={`mt-5 text-base font-light leading-relaxed ${dark ? "text-white/75" : "text-slate-500"}`}>
          {description}
        </p>
      )}
    </div>
  );
}

function Button({
  href,
  children,
  variant = "yellow",
  className = "",
}: {
  href: string;
  children: ReactNode;
  variant?: "yellow" | "navy" | "outline-light" | "outline-dark" | "white";
  className?: string;
}) {
  const styles = {
    yellow: "bg-[#fdb913] text-[#0b1f4d] hover:bg-[#ffc83d]",
    navy: "bg-[#0b1f4d] text-white hover:bg-[#13306e]",
    "outline-light": "border-2 border-white/60 text-white hover:border-white hover:bg-white/10",
    "outline-dark": "border-2 border-[#0b1f4d] text-[#0b1f4d] hover:bg-[#0b1f4d] hover:text-white",
    white: "bg-white text-[#0b1f4d] hover:bg-[#fdb913]",
  }[variant];

  return (
    <a
      href={href}
      {...(isExternal(href) ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={`inline-flex items-center justify-center gap-3 rounded-full px-7 py-3.5 text-xs font-bold uppercase tracking-[0.15em] transition-colors ${styles} ${className}`}
    >
      {children}
    </a>
  );
}

function VideoCard({ video }: { video: SummitVideo }) {
  const embed = getSummitVideoEmbed(video.url);
  const phaseLabel = SUMMIT_PHASES.find((phase) => phase.value === video.phase)?.shortLabel;

  return (
    <article className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04]">
      <div className="relative aspect-video bg-black">
        {embed?.kind === "iframe" && (
          <iframe
            src={embed.src}
            title={video.title || "Vidéo SAIEN Summit"}
            className="absolute inset-0 h-full w-full"
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        )}
        {embed?.kind === "file" && (
          <video src={embed.src} controls preload="metadata" className="absolute inset-0 h-full w-full bg-black" />
        )}
        {embed?.kind === "link" && (
          <a
            href={embed.src}
            target="_blank"
            rel="noopener noreferrer"
            className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white/90 hover:text-white"
          >
            <PlayCircle className="h-12 w-12" aria-hidden="true" />
            <span className="text-sm font-medium">Voir la vidéo</span>
          </a>
        )}
      </div>
      <div className="p-5">
        {phaseLabel && (
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#fdb913]">{phaseLabel}</span>
        )}
        {video.title && <h3 className="mt-1 font-bold uppercase text-white">{video.title}</h3>}
        {video.description && (
          <p className="mt-1 whitespace-pre-line text-sm font-light text-white/70">{video.description}</p>
        )}
      </div>
    </article>
  );
}

function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<{ status: "idle" | "loading" | "done" | "error"; message?: string }>({
    status: "idle",
  });

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setState({ status: "error", message: "Veuillez saisir une adresse email valide." });
      return;
    }
    setState({ status: "loading" });
    try {
      await subscribeToNewsletter(email.trim().toLowerCase(), "summit");
      setEmail("");
      setState({ status: "done", message: "Merci ! Vous recevrez les actualités du Summit." });
    } catch (error) {
      setState({ status: "error", message: getApiErrorMessage(error, "Inscription impossible pour le moment.") });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="w-full lg:max-w-md" noValidate>
      <div className="flex items-center rounded-full border border-white/15 bg-white/[0.06] p-1.5">
        <label htmlFor="summit-newsletter-email" className="sr-only">
          Adresse email
        </label>
        <input
          id="summit-newsletter-email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="vous@exemple.com"
          className="h-11 min-w-0 flex-1 bg-transparent px-4 text-sm text-white placeholder:text-white/60 focus:outline-none"
        />
        <button
          type="submit"
          disabled={state.status === "loading"}
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-[#fdb913] px-6 text-xs font-bold uppercase tracking-[0.15em] text-[#0b1f4d] transition-colors hover:bg-[#ffc83d] disabled:opacity-60"
        >
          {state.status === "loading" && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          S&apos;abonner
        </button>
      </div>
      <p
        role="status"
        className={`mt-3 min-h-5 px-4 text-sm ${state.status === "error" ? "text-rose-300" : "text-emerald-300"}`}
      >
        {state.message}
      </p>
    </form>
  );
}

export default function SummitPageView({ title, content, isPreview = false }: SummitPageViewProps) {
  const now = useNow();
  const countdown = getCountdown(content.startsAt, now);
  const phaseNow: SummitPhase = now === null ? "before" : getSummitCurrentPhase(content.startsAt, new Date(now));

  const [slideIndex, setSlideIndex] = useState(0);
  const [selectedPhase, setSelectedPhase] = useState<SummitPhase | null>(null);
  const [selectedActivity, setSelectedActivity] = useState(0);
  const [videoPhase, setVideoPhase] = useState<SummitPhase | "all">("all");
  const [showFullProgramme, setShowFullProgramme] = useState(false);

  const fullTitle = title || "SAIEN Summit";
  const { first: titleFirst, second: titleSecond } = splitTitle(fullTitle);
  const shortName = titleSecond.match(/\d{4}/) ? `${titleFirst} ${titleSecond}` : fullTitle;
  const keyFigures = useMemo(() => deriveKeyFigures(content), [content]);
  const programmeGroups = useMemo(() => groupProgramme(content.programme), [content.programme]);
  const gallery = content.gallery.filter((item) => item.imageUrl);

  const slides = useMemo(() => {
    const images = [content.heroImageUrl, ...content.gallery.map((item) => item.imageUrl)].filter(Boolean);
    return images.length > 0 ? images.slice(0, 6) : DEFAULT_SLIDES;
  }, [content.heroImageUrl, content.gallery]);
  const currentSlide = slideIndex % slides.length;
  const aboutVisual = slides[Math.min(1, slides.length - 1)];

  useEffect(() => {
    if (slides.length < 2) return;
    const timer = window.setInterval(() => setSlideIndex((index) => (index + 1) % slides.length), SLIDE_DURATION_MS);
    return () => window.clearInterval(timer);
  }, [slides.length, slideIndex]);

  const contactEmail = content.contacts.find((contact) => contact.email)?.email ?? "";
  const mailto = (subject: string) =>
    contactEmail ? `mailto:${contactEmail}?subject=${encodeURIComponent(`${subject} – ${fullTitle}`)}` : "/contact";
  const registrationHref = content.registrationUrl || mailto("Inscription");
  const registrationLabel = content.registrationLabel || "S'inscrire";

  const phasesWithActivities = SUMMIT_PHASES.filter((phase) =>
    content.activities.some((activity) => activity.phase === phase.value),
  );
  // Par défaut, on affiche la phase en cours (avant / jour J / après) si elle contient des activités.
  const activityPhase =
    selectedPhase ??
    (phasesWithActivities.some((phase) => phase.value === phaseNow) ? phaseNow : phasesWithActivities[0]?.value);
  const phaseActivities = content.activities.filter((activity) => activity.phase === activityPhase);
  const activeIndex = Math.min(selectedActivity, phaseActivities.length - 1);
  const activeActivity = phaseActivities[activeIndex];

  const videoPhases = SUMMIT_PHASES.filter((phase) => content.videos.some((video) => video.phase === phase.value));
  const visibleVideos = videoPhase === "all" ? content.videos : content.videos.filter((v) => v.phase === videoPhase);

  const heroBadge = [content.edition, phaseNow === "after" ? "Merci à tous" : "Inscriptions ouvertes"]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className={`${summitFont.className} bg-white text-[#0b1f4d]`}>
      {isPreview && (
        <div className="bg-amber-100 px-4 py-2 text-center text-sm font-medium text-amber-800">
          Aperçu : cette version n&apos;est pas encore publiée.
        </div>
      )}

      {/* ── Bandeau d'annonce ── */}
      {(content.hashtag || content.dateLabel) && (
        <div className="border-b-2 border-[#fdb913] bg-[#071538] px-4 py-2.5 text-white">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-4 gap-y-2 text-center text-xs sm:text-sm">
            <Megaphone className="hidden h-4 w-4 text-[#fdb913] sm:block" aria-hidden="true" />
            <p className="font-light text-white/85">
              {content.hashtag && <span className="font-bold text-white">{content.hashtag}</span>}
              {content.hashtag && content.dateLabel && " · "}
              {content.dateLabel && <span className="font-bold text-white">{content.dateLabel}</span>}
              {content.location && <span className="hidden md:inline"> — {content.location}</span>}
            </p>
            {phaseNow !== "after" && (
              <a
                href={registrationHref}
                {...(isExternal(registrationHref) ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#fdb913] px-4 py-1 text-xs font-bold text-[#0b1f4d] hover:bg-[#ffc83d]"
              >
                {registrationLabel}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      )}

      {/* ── Hero ── */}
      <section className="relative overflow-hidden bg-[#0b1f4d] text-white" aria-labelledby="summit-title">
        {slides.map((src, index) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={src}
            src={src}
            alt=""
            aria-hidden={index !== currentSlide}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${
              index === currentSlide ? "opacity-100" : "opacity-0"
            }`}
          />
        ))}
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#0b1f4d] via-[#0b1f4d]/85 to-[#0b1f4d]/45"
          aria-hidden="true"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b1f4d]/80 via-transparent to-transparent" aria-hidden="true" />

        <div className="relative mx-auto grid max-w-6xl gap-12 px-4 pb-40 pt-16 sm:px-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-center lg:px-8 lg:pb-44 lg:pt-20">
          <div>
            <p className="inline-flex items-center gap-2.5 rounded-full border border-[#fdb913]/60 bg-[#fdb913]/10 px-5 py-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#fdb913]">
              <span className="h-2 w-2 rounded-full bg-[#fdb913]" aria-hidden="true" />
              {heroBadge}
            </p>

            <h1
              id="summit-title"
              className="mt-7 text-5xl font-black uppercase leading-[0.95] tracking-tight sm:text-6xl lg:text-7xl"
            >
              {titleFirst}
              {titleSecond && <span className="block text-[#fdb913]">{titleSecond}</span>}
            </h1>

            <p className="mt-7 max-w-xl text-lg font-light leading-relaxed text-white/90 sm:text-xl">
              {content.theme && <span className="font-medium text-white">« {content.theme} ». </span>}
              {content.subtitle}
            </p>

            <div className="mt-7 flex flex-wrap gap-x-8 gap-y-3 text-sm font-bold sm:text-base">
              {content.dateLabel && (
                <span className="inline-flex items-center gap-2.5">
                  <CalendarDays className="h-5 w-5 text-[#fdb913]" aria-hidden="true" />
                  {content.dateLabel}
                </span>
              )}
              {content.location && (
                <span className="inline-flex items-center gap-2.5">
                  <MapPin className="h-5 w-5 text-[#fdb913]" aria-hidden="true" />
                  {content.location}
                </span>
              )}
            </div>

            <div className="mt-9 flex flex-wrap gap-4">
              {phaseNow !== "after" && (
                <Button href={registrationHref}>
                  {registrationLabel}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              )}
              <Button href={mailto("Partenariat")} variant="outline-light">
                Devenir partenaire
              </Button>
            </div>

            {slides.length > 1 && (
              <div className="mt-10 flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => setSlideIndex((currentSlide - 1 + slides.length) % slides.length)}
                  aria-label="Photo précédente"
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-white/40 text-white transition-colors hover:border-white hover:bg-white/10"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <div className="flex items-center gap-2">
                  {slides.map((src, index) => (
                    <button
                      key={src}
                      type="button"
                      onClick={() => setSlideIndex(index)}
                      aria-label={`Photo ${index + 1}`}
                      aria-current={index === currentSlide}
                      className={`h-1 w-12 rounded-full transition-colors ${
                        index <= currentSlide ? "bg-[#fdb913]" : "bg-white/30 hover:bg-white/60"
                      }`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setSlideIndex((currentSlide + 1) % slides.length)}
                  aria-label="Photo suivante"
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-white/40 text-white transition-colors hover:border-white hover:bg-white/10"
                >
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          {/* Compte à rebours */}
          <aside className="relative rounded-3xl border border-white/15 bg-white/[0.08] p-7 shadow-2xl backdrop-blur-md">
            <span className="absolute left-6 right-6 top-0 h-1 -translate-y-px rounded-b-full bg-[#fdb913]" aria-hidden="true" />
            {phaseNow === "before" && (
              <>
                <h2 className="text-sm font-bold uppercase tracking-[0.2em] text-white">
                  Compte à rebours · {shortName}
                </h2>
                <div className="mt-6 grid grid-cols-4 gap-3">
                  {[
                    { value: countdown?.days, label: "Jours" },
                    { value: countdown?.hours, label: "Heures" },
                    { value: countdown?.minutes, label: "Min" },
                    { value: countdown?.seconds, label: "Sec" },
                  ].map((unit) => (
                    <div key={unit.label} className="rounded-xl bg-[#0b1f4d]/80 py-4 text-center ring-1 ring-white/10">
                      <span className="block text-3xl font-black tabular-nums text-white sm:text-4xl">
                        {unit.value === undefined ? "--" : pad(unit.value)}
                      </span>
                      <span className="mt-1 block text-[10px] font-bold uppercase tracking-[0.15em] text-[#fdb913]">
                        {unit.label}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
            {phaseNow === "during" && (
              <div className="py-4 text-center">
                <span className="inline-flex items-center gap-2 rounded-full bg-red-500 px-4 py-1.5 text-xs font-bold uppercase tracking-wider">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-white" aria-hidden="true" />
                  En direct
                </span>
                <p className="mt-4 text-3xl font-black uppercase">C&apos;est aujourd&apos;hui !</p>
              </div>
            )}
            {phaseNow === "after" && (
              <div className="py-4 text-center">
                <p className="text-2xl font-black uppercase">Merci pour cette édition</p>
                <p className="mt-2 text-sm font-light text-white/75">Retrouvez les vidéos et la galerie ci-dessous.</p>
              </div>
            )}
            {phaseNow !== "after" && (
              <a
                href={registrationHref}
                {...(isExternal(registrationHref) ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="mt-6 flex w-full items-center justify-center gap-3 rounded-full bg-[#fdb913] px-5 py-4 text-xs font-bold uppercase tracking-[0.18em] text-[#0b1f4d] transition-colors hover:bg-[#ffc83d]"
              >
                Réserver ma place
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            )}
          </aside>
        </div>
      </section>

      {/* ── Chiffres clés (carte qui chevauche le hero) ── */}
      {keyFigures.length > 0 && (
        <section aria-label="Chiffres clés" className="relative z-10 mx-auto -mt-28 max-w-6xl px-4 sm:px-6 lg:px-8">
          <dl className="grid grid-cols-2 overflow-hidden rounded-3xl border-t-4 border-[#fdb913] bg-white shadow-[0_30px_60px_-25px_rgba(11,31,77,0.35)] lg:grid-cols-4">
            {keyFigures.map((figure, index) => {
              const { number, suffix } = splitFigure(figure.value);
              return (
                <div
                  key={`${figure.label}-${index}`}
                  className={`flex flex-col-reverse px-6 py-7 sm:px-8 ${index > 0 ? "lg:border-l" : ""} ${
                    index % 2 === 1 ? "border-l" : ""
                  } ${index >= 2 ? "border-t lg:border-t-0" : ""} border-slate-100`}
                >
                  <dt className="mt-2 text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500">
                    {figure.label}
                  </dt>
                  <dd className="text-4xl font-black text-[#0b1f4d] sm:text-5xl">
                    <CountUp value={number} />
                    {suffix && <span className="text-[#fdb913]">{suffix}</span>}
                  </dd>
                </div>
              );
            })}
          </dl>
        </section>
      )}

      {/* ── À propos ── */}
      {(content.about || content.patronName) && (
        <section id="presentation" aria-labelledby="presentation-title" className="scroll-mt-20 py-24 lg:py-28">
          <div className="mx-auto grid max-w-6xl gap-14 px-4 sm:px-6 lg:grid-cols-2 lg:items-center lg:px-8">
            <div>
              <Eyebrow align="left">À propos du Summit</Eyebrow>
              <h2
                id="presentation-title"
                className="mt-4 text-4xl font-black uppercase leading-[1.02] tracking-tight text-[#0b1f4d] sm:text-5xl"
              >
                Là où la diaspora <span className="text-[#fdb913]">façonne l&apos;IA</span> de demain
              </h2>
              {content.about &&
                content.about
                  .split(/\n\s*\n/)
                  .filter(Boolean)
                  .map((paragraph, index) => (
                    <p
                      key={index}
                      className={
                        index === 0
                          ? "mt-6 text-lg font-medium leading-relaxed text-[#0b1f4d]"
                          : "mt-4 font-light leading-relaxed text-slate-500"
                      }
                    >
                      {paragraph}
                    </p>
                  ))}

              {content.patronName && (
                <div className="mt-7 flex items-center gap-4 rounded-2xl border border-slate-100 bg-slate-50 p-4">
                  {content.patronPhotoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={content.patronPhotoUrl} alt="" className="h-14 w-14 rounded-full object-cover" />
                  ) : (
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#0b1f4d] font-black text-[#fdb913]">
                      {initialsOf(content.patronName)}
                    </span>
                  )}
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#fdb913]">Marraine</p>
                    <p className="font-bold text-[#0b1f4d]">{content.patronName}</p>
                    {content.patronRole && <p className="text-sm font-light text-slate-500">{content.patronRole}</p>}
                  </div>
                </div>
              )}

              <div className="mt-8">
                <Button href={content.programme.length > 0 ? "#programme" : registrationHref} variant="navy">
                  Découvrir le programme
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>

            <div className="group relative pb-10 lg:pb-0">
              <div className="overflow-hidden rounded-3xl shadow-[0_40px_70px_-35px_rgba(11,31,77,0.55)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={aboutVisual}
                  alt={`Participants du ${fullTitle}`}
                  className="aspect-[4/3] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 lg:aspect-[5/4]"
                />
              </div>
              <div className="absolute bottom-0 left-0 rounded-2xl bg-[#0b1f4d] px-6 py-5 text-white shadow-xl transition-transform duration-500 group-hover:-translate-y-2 sm:-left-6 lg:bottom-12">
                <p className="text-3xl font-black text-[#fdb913]">{shortName.replace(/^SAIEN\s+/i, "") || "SAIEN"}</p>
                <p className="mt-1 text-xs font-light text-white/85">
                  {[content.location, content.dateLabel].filter(Boolean).join(" · ")}
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ── Pourquoi participer ── */}
      {content.objectives.length > 0 && (
        <section aria-labelledby="objectifs-title" className="pb-24 lg:pb-28">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <SectionHeading eyebrow="Pourquoi participer" title="Une journée pour" highlight="agir" id="objectifs-title" />
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {content.objectives.map((objective, index) => {
                const Icon = OBJECTIVE_ICONS[index % OBJECTIVE_ICONS.length];
                return (
                  <article
                    key={objective}
                    className="group relative rounded-2xl border border-slate-200 bg-white p-7 transition-all duration-300 hover:-translate-y-1.5 hover:border-[#fdb913] hover:shadow-[0_25px_50px_-30px_rgba(11,31,77,0.45)]"
                  >
                    <span className={`absolute right-5 top-3 text-5xl font-black ${OUTLINED_NUMBER_MUTED}`}>
                      {pad(index + 1)}
                    </span>
                    <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#fdb913] text-[#0b1f4d] transition-colors duration-300 group-hover:bg-[#0b1f4d] group-hover:text-[#fdb913]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <p className="mt-6 text-base font-bold uppercase leading-snug text-[#0b1f4d]">{objective}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ── Intervenants ── */}
      {content.speakers.length > 0 && (
        <section id="intervenants" aria-labelledby="intervenants-title" className="scroll-mt-20 bg-[#f3f5f9] py-24 lg:py-28">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <SectionHeading
              eyebrow="Intervenants"
              title="Les voix qui façonnent"
              highlight="l'IA de demain"
              description="Chercheurs, entrepreneurs, diplomates et experts de la diaspora prennent la parole tout au long de la journée."
              id="intervenants-title"
            />
            <ul className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
              {content.speakers.map((speaker, index) => (
                <li
                  key={`${speaker.name}-${index}`}
                  className="group relative aspect-[3/4] overflow-hidden rounded-2xl bg-[#0b1f4d] ring-0 ring-[#fdb913] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_30px_50px_-25px_rgba(11,31,77,0.7)] hover:ring-2"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={speaker.photoUrl || SPEAKER_PLACEHOLDER}
                    alt={speaker.photoUrl ? speaker.name : ""}
                    loading="lazy"
                    className={`absolute inset-0 h-full w-full object-cover transition-all duration-700 ease-out group-hover:scale-110 ${
                      speaker.photoUrl ? "" : "saturate-[0.85] group-hover:saturate-100"
                    }`}
                  />
                  {!speaker.photoUrl && (
                    <span
                      className="absolute bottom-[42%] right-4 flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#fdb913] bg-[#0b1f4d]/75 text-base font-black text-[#fdb913] backdrop-blur-sm transition-transform duration-500 group-hover:scale-110 sm:h-14 sm:w-14 sm:text-lg"
                      aria-hidden="true"
                    >
                      {initialsOf(speaker.name)}
                    </span>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0b1f4d] via-[#0b1f4d]/30 to-transparent transition-opacity duration-500 group-hover:opacity-90" />
                  <span
                    className="absolute inset-x-0 bottom-0 h-1 origin-left scale-x-0 bg-[#fdb913] transition-transform duration-500 group-hover:scale-x-100"
                    aria-hidden="true"
                  />
                  {speaker.toBeConfirmed && (
                    <span className="absolute left-3 top-3 rounded-full bg-[#fdb913] px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#0b1f4d] sm:text-[10px]">
                      À confirmer
                    </span>
                  )}
                  {speaker.linkedin && (
                    <a
                      href={speaker.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`LinkedIn de ${speaker.name}`}
                      className="absolute right-3 top-3 rounded-full bg-white/15 p-2 text-white backdrop-blur-sm transition-colors hover:bg-white hover:text-[#0a66c2]"
                    >
                      <Linkedin className="h-4 w-4" />
                    </a>
                  )}
                  <div className="absolute inset-x-0 bottom-0 p-4 transition-transform duration-500 group-hover:-translate-y-1.5 sm:p-5">
                    <p className="text-sm font-bold leading-tight text-white sm:text-base">{speaker.name}</p>
                    {(speaker.role || speaker.organization || speaker.session) && (
                      <p className="mt-2 line-clamp-3 border-l-2 border-[#fdb913] pl-2.5 text-[11px] font-medium leading-snug text-[#fdb913] sm:text-xs">
                        {[speaker.role, speaker.organization].filter(Boolean).join(", ") || speaker.session}
                      </p>
                    )}
                    {speaker.session && (speaker.role || speaker.organization) && (
                      <p className="grid grid-rows-[0fr] text-[11px] font-light text-white/85 transition-all duration-500 group-hover:mt-2 group-hover:grid-rows-[1fr] sm:text-xs">
                        <span className="overflow-hidden">{speaker.session}</span>
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-10 flex flex-wrap justify-center gap-3">
              {content.programme.length > 0 && (
                <Button href="#programme" variant="navy">
                  Voir le programme
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              )}
              <Button href={mailto("Proposition d'intervention")} variant="outline-dark">
                Proposer une intervention
              </Button>
            </div>
          </div>
        </section>
      )}

      {/* ── Programme ── */}
      {content.programme.length > 0 && (
        <section
          id="programme"
          aria-labelledby="programme-title"
          className="relative scroll-mt-20 overflow-hidden bg-[#0b1f4d] py-24 text-white lg:py-28"
        >
          <span
            className="pointer-events-none absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full border border-white/10"
            aria-hidden="true"
          />
          <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <SectionHeading
              eyebrow="Programme"
              title="Une journée."
              highlight="Un réseau."
              description={
                content.statusNote ||
                "Conférences, vitrine des projets de la communauté, table ronde et feuille de route : voici le déroulé de la journée."
              }
              id="programme-title"
              tone="dark"
            />

            <div className="grid gap-5 md:grid-cols-2">
              {programmeGroups.map((group, groupIndex) => {
                const { label, title: blockTitle } = splitBlock(group.block || "Programme");
                return (
                  <article
                    key={`${group.block}-${groupIndex}`}
                    className="rounded-2xl border border-white/10 bg-white/[0.04] p-7 sm:p-8"
                  >
                    <span className={`text-6xl font-black leading-none ${OUTLINED_NUMBER}`}>{pad(groupIndex + 1)}</span>
                    <p className="mt-5 text-xs font-bold uppercase tracking-[0.2em] text-[#fdb913]">
                      {[label, blockTimeRange(group.items)].filter(Boolean).join(" · ")}
                    </p>
                    <h3 className="mt-2 text-2xl font-bold uppercase">{blockTitle}</h3>
                    <p className="mt-3 font-light leading-relaxed text-white/70">
                      {group.items.map((item) => item.title).join(", ")}.
                    </p>
                  </article>
                );
              })}
            </div>

            {showFullProgramme && (
              <ol className="mt-10 divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">
                {content.programme.map((item, index) => (
                  <li key={`${item.time}-${index}`} className="grid gap-2 p-5 sm:grid-cols-[170px_1fr] sm:gap-6 sm:p-6">
                    <span className="text-sm font-bold text-[#fdb913]">{item.time}</span>
                    <div>
                      <p className="font-bold uppercase">{item.title}</p>
                      {item.description && (
                        <p className="mt-1 whitespace-pre-line text-sm font-light text-white/70">{item.description}</p>
                      )}
                      {item.speakers && <p className="mt-1.5 text-sm text-white/85">{item.speakers}</p>}
                    </div>
                  </li>
                ))}
              </ol>
            )}

            <div className="mt-12 flex justify-center">
              <button
                type="button"
                onClick={() => setShowFullProgramme((value) => !value)}
                aria-expanded={showFullProgramme}
                className="inline-flex items-center gap-3 rounded-full bg-[#fdb913] px-7 py-3.5 text-xs font-bold uppercase tracking-[0.15em] text-[#0b1f4d] transition-colors hover:bg-[#ffc83d]"
              >
                {showFullProgramme ? "Masquer le programme détaillé" : "Programme détaillé"}
                <ArrowRight
                  className={`h-4 w-4 transition-transform ${showFullProgramme ? "-rotate-90" : "rotate-90"}`}
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* ── Temps forts (avant / jour J / après) ── */}
      {activeActivity && (
        <section id="activites" aria-labelledby="activites-title" className="scroll-mt-20 py-24 lg:py-28">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <SectionHeading
              eyebrow="Temps forts"
              title="Ce qui se passe"
              highlight="autour du Summit"
              description="Le Summit se vit bien au-delà d'une journée : suivez les rendez-vous qui le préparent et le prolongent."
              id="activites-title"
            />

            {phasesWithActivities.length > 1 && (
              <div role="tablist" aria-label="Phases du Summit" className="mb-10 flex flex-wrap justify-center gap-2">
                {phasesWithActivities.map((phase) => (
                  <button
                    key={phase.value}
                    type="button"
                    role="tab"
                    aria-selected={activityPhase === phase.value}
                    onClick={() => {
                      setSelectedPhase(phase.value);
                      setSelectedActivity(0);
                    }}
                    className={`rounded-full px-5 py-2 text-[11px] font-bold uppercase tracking-[0.15em] transition-colors ${
                      activityPhase === phase.value
                        ? "bg-[#fdb913] text-[#0b1f4d]"
                        : "border border-slate-200 text-slate-500 hover:border-[#0b1f4d] hover:text-[#0b1f4d]"
                    }`}
                  >
                    {phase.label}
                  </button>
                ))}
              </div>
            )}

            <div className="grid gap-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.1fr)] lg:items-start">
              <ol className="space-y-3">
                {phaseActivities.map((activity, index) => {
                  const isActive = index === activeIndex;
                  return (
                    <li key={`${activity.title}-${index}`}>
                      <button
                        type="button"
                        onClick={() => setSelectedActivity(index)}
                        aria-pressed={isActive}
                        className={`flex w-full items-center gap-4 rounded-xl px-5 py-4 text-left transition-all ${
                          isActive
                            ? "bg-[#0b1f4d] text-white shadow-[0_15px_30px_-15px_rgba(11,31,77,0.6)]"
                            : "border border-slate-200 bg-white text-slate-600 hover:border-[#0b1f4d]/40"
                        }`}
                      >
                        <span
                          className={`text-2xl font-black leading-none ${isActive ? "text-[#fdb913]" : OUTLINED_NUMBER_MUTED}`}
                        >
                          {pad(index + 1)}
                        </span>
                        <span className="flex-1 text-sm font-bold">{activity.title}</span>
                        {activity.status === "done" && (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" aria-label="Réalisé" />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ol>

              <article className="group overflow-hidden rounded-3xl border-b-4 border-[#fdb913] bg-white shadow-[0_35px_70px_-35px_rgba(11,31,77,0.45)]">
                <div className="relative aspect-[16/9] overflow-hidden bg-[#0b1f4d]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    key={`${activityPhase}-${activeIndex}`}
                    src={activeActivity.imageUrl || slides[activeIndex % slides.length]}
                    alt=""
                    className="h-full w-full object-cover transition-transform duration-700 ease-out animate-in fade-in group-hover:scale-105"
                  />
                  <span className="absolute left-4 top-4 rounded-full bg-[#0b1f4d]/85 px-3 py-1 text-xs font-bold tracking-wider text-white">
                    {pad(activeIndex + 1)} / {pad(phaseActivities.length)}
                  </span>
                </div>
                <div className="p-7 sm:p-8">
                  <div className="flex flex-wrap items-center gap-2">
                    {activeActivity.dateLabel && (
                      <span className="rounded-full bg-[#fdb913]/20 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.15em] text-[#a26c00]">
                        {activeActivity.dateLabel}
                      </span>
                    )}
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.15em] text-slate-500">
                      {SUMMIT_ACTIVITY_STATUSES.find((status) => status.value === activeActivity.status)?.label}
                    </span>
                  </div>
                  <h3 className="mt-4 text-2xl font-bold text-[#0b1f4d]">{activeActivity.title}</h3>
                  {activeActivity.description && (
                    <p className="mt-3 whitespace-pre-line font-light leading-relaxed text-slate-500">
                      {activeActivity.description}
                    </p>
                  )}
                  {activeActivity.link && (
                    <a
                      href={activeActivity.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-[#0b1f4d] hover:text-[#a26c00]"
                    >
                      {activeActivity.linkLabel || "En savoir plus"}
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </article>
            </div>
          </div>
        </section>
      )}

      {/* ── Appel à projets (bandeau jaune) ── */}
      {phaseNow !== "after" && (
        <section aria-labelledby="projets-title" className="bg-gradient-to-br from-[#fdb913] to-[#ffd25c] py-20 lg:py-24">
          <div className="mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:px-8">
            <div>
              <Eyebrow align="left">Appel à projets</Eyebrow>
              <h2
                id="projets-title"
                className="mt-4 text-4xl font-black uppercase leading-[1.02] tracking-tight text-[#0b1f4d] sm:text-5xl"
              >
                Présentez votre projet
                <span className="block text-white">au Summit</span>
              </h2>
              <p className="mt-5 max-w-xl font-light leading-relaxed text-[#0b1f4d]/80">
                Montez sur scène lors de la vitrine des projets et startups de la communauté, devant des experts, des
                partenaires et des institutions.
              </p>
              <ul className="mt-6 space-y-3">
                {[
                  "Ouvert aux startups, chercheurs et porteurs de projets IA de la communauté",
                  "Présentation devant des experts, partenaires et institutions",
                  "Visibilité auprès de tout le réseau SAIEN et de la diaspora",
                ].map((point) => (
                  <li key={point} className="flex items-start gap-3 text-sm font-medium text-[#0b1f4d]">
                    <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    {point}
                  </li>
                ))}
              </ul>
              <div className="mt-8">
                <Button href={mailto("Candidature appel à projets")} variant="navy">
                  Proposer mon projet
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
            <div className="hidden h-64 w-64 items-center justify-center rounded-full border-2 border-dashed border-[#0b1f4d]/30 lg:flex">
              <Trophy className="h-32 w-32 text-[#0b1f4d]" strokeWidth={1.75} aria-hidden="true" />
            </div>
          </div>
        </section>
      )}

      {/* ── Vidéos ── */}
      {content.videos.length > 0 && (
        <section id="videos" aria-labelledby="videos-title" className="scroll-mt-20 bg-[#0b1f4d] py-24 lg:py-28">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <SectionHeading eyebrow="En vidéo" title="Revivez" highlight="le Summit" id="videos-title" tone="dark" />
            {videoPhases.length > 1 && (
              <div role="tablist" aria-label="Filtrer les vidéos" className="mb-10 flex flex-wrap justify-center gap-2">
                {[{ value: "all" as const, label: "Toutes" }, ...videoPhases].map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    role="tab"
                    aria-selected={videoPhase === option.value}
                    onClick={() => setVideoPhase(option.value)}
                    className={`rounded-full px-5 py-2 text-[11px] font-bold uppercase tracking-[0.15em] transition-colors ${
                      videoPhase === option.value
                        ? "bg-[#fdb913] text-[#0b1f4d]"
                        : "border border-white/20 text-white/75 hover:border-[#fdb913]"
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            )}
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {visibleVideos.map((video, index) => (
                <VideoCard key={`${video.url}-${index}`} video={video} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── Galerie ── */}
      {gallery.length > 0 && (
        <section id="galerie" aria-labelledby="galerie-title" className="scroll-mt-20 py-24 lg:py-28">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <SectionHeading eyebrow="Retour en images" title="La" highlight="galerie" id="galerie-title" />
            <ul className="grid auto-rows-[180px] grid-cols-2 gap-3 md:grid-cols-4">
              {gallery.map((item, index) => (
                <li
                  key={`${item.imageUrl}-${index}`}
                  className={`group relative overflow-hidden rounded-2xl ${index % 5 === 0 ? "md:col-span-2 md:row-span-2" : ""}`}
                >
                  <a href={item.imageUrl} target="_blank" rel="noopener noreferrer" className="block h-full">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.imageUrl}
                      alt={item.caption}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    {item.caption && (
                      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-3 text-xs text-white">
                        {item.caption}
                      </span>
                    )}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* ── Partenaires ── */}
      <section id="partenaires" aria-labelledby="partenaires-title" className="scroll-mt-20 py-24 lg:py-28">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <SectionHeading eyebrow="Partenaires" title="Nos" highlight="partenaires" id="partenaires-title" />
          {content.partners.length === 0 ? (
            <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 p-10 text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-[#fdb913] text-[#0b1f4d]">
                <Handshake className="h-6 w-6" aria-hidden="true" />
              </span>
              <p className="mt-5 text-xl font-bold uppercase text-[#0b1f4d]">Associez votre marque au Summit</p>
              <p className="mt-2 font-light text-slate-500">
                Entreprises, institutions et organisations : rejoignez les partenaires de cette édition.
              </p>
              <div className="mt-7">
                <Button href={mailto("Partenariat")} variant="navy">
                  Devenir partenaire
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          ) : (
            <div className="relative overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_8%,black_92%,transparent)]">
              <ul className={`flex w-max gap-5 ${content.partners.length >= 4 ? "animate-marquee" : "mx-auto"}`}>
                {(content.partners.length >= 4 ? [...content.partners, ...content.partners] : content.partners).map(
                  (partner, index) => {
                    const duplicate = index >= content.partners.length;
                    const inner = partner.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={partner.logoUrl} alt={partner.name} className="h-16 w-36 object-contain" />
                    ) : (
                      <span className="text-center font-bold text-[#0b1f4d]">{partner.name}</span>
                    );
                    const className =
                      "flex h-28 w-48 items-center justify-center rounded-2xl border border-slate-200 bg-white px-5";
                    return (
                      <li key={`${partner.name}-${index}`} aria-hidden={duplicate ? true : undefined}>
                        {partner.url ? (
                          <a
                            href={partner.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={partner.category ? `${partner.name} · ${partner.category}` : partner.name}
                            tabIndex={duplicate ? -1 : undefined}
                            className={`${className} transition-shadow hover:shadow-md`}
                          >
                            {inner}
                          </a>
                        ) : (
                          <div className={className}>{inner}</div>
                        )}
                      </li>
                    );
                  },
                )}
              </ul>
            </div>
          )}
        </div>
      </section>

      {/* ── Infos pratiques ── */}
      {(content.practicalInfo.length > 0 || content.contacts.length > 0 || content.documents.length > 0) && (
        <section id="infos" aria-labelledby="infos-title" className="scroll-mt-20 bg-[#f3f5f9] py-24 lg:py-28">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <SectionHeading eyebrow="Pour venir" title="Infos" highlight="pratiques" id="infos-title" />
            <div className="grid gap-5 lg:grid-cols-3">
              <div className="rounded-2xl border-t-4 border-[#fdb913] bg-[#0b1f4d] p-7 text-white">
                <h3 className="text-sm font-bold uppercase tracking-[0.18em] text-[#fdb913]">Le lieu</h3>
                <ul className="mt-5 space-y-4 text-sm font-light">
                  {content.location && (
                    <li className="flex gap-3">
                      <MapPin className="h-5 w-5 shrink-0 text-[#fdb913]" aria-hidden="true" />
                      {content.location}
                    </li>
                  )}
                  {content.dateLabel && (
                    <li className="flex gap-3">
                      <CalendarDays className="h-5 w-5 shrink-0 text-[#fdb913]" aria-hidden="true" />
                      {content.dateLabel}
                    </li>
                  )}
                  {content.timeLabel && (
                    <li className="flex gap-3">
                      <Clock className="h-5 w-5 shrink-0 text-[#fdb913]" aria-hidden="true" />
                      {content.timeLabel}
                    </li>
                  )}
                </ul>
              </div>

              {content.practicalInfo.length > 0 && (
                <div className="rounded-2xl border-t-4 border-[#fdb913] bg-white p-7 shadow-sm">
                  <h3 className="text-sm font-bold uppercase tracking-[0.18em] text-[#0b1f4d]">À savoir</h3>
                  <ul className="mt-5 space-y-4">
                    {content.practicalInfo.map((info) => (
                      <li key={info} className="flex gap-3 text-sm font-light leading-relaxed text-slate-600">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#fdb913]" aria-hidden="true" />
                        {info}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="space-y-5">
                {content.contacts.length > 0 && (
                  <div className="rounded-2xl border-t-4 border-[#fdb913] bg-white p-7 shadow-sm">
                    <h3 className="text-sm font-bold uppercase tracking-[0.18em] text-[#0b1f4d]">Contacts</h3>
                    <ul className="mt-5 space-y-4">
                      {content.contacts.map((contact) => (
                        <li key={`${contact.name}-${contact.email}`} className="text-sm">
                          <p className="font-bold text-[#0b1f4d]">{contact.name}</p>
                          {contact.role && <p className="font-light text-slate-500">{contact.role}</p>}
                          {contact.email && (
                            <a
                              href={`mailto:${contact.email}`}
                              className="mt-0.5 inline-flex items-center gap-1.5 font-medium text-[#0b1f4d] hover:text-[#a26c00]"
                            >
                              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                              {contact.email}
                            </a>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {content.documents.length > 0 && (
                  <div className="rounded-2xl border-t-4 border-[#fdb913] bg-white p-7 shadow-sm">
                    <h3 className="text-sm font-bold uppercase tracking-[0.18em] text-[#0b1f4d]">Documents</h3>
                    <ul className="mt-5 space-y-2">
                      {content.documents.map((doc) => (
                        <li key={`${doc.title}-${doc.url}`}>
                          <a
                            href={doc.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 text-sm font-medium text-[#0b1f4d] hover:text-[#a26c00]"
                          >
                            <FileText className="h-4 w-4" aria-hidden="true" />
                            {doc.title || doc.url}
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ── Newsletter ── */}
      <section
        aria-labelledby="newsletter-title"
        className="relative overflow-hidden border-b-4 border-[#fdb913] bg-gradient-to-br from-[#071538] via-[#0b1f4d] to-[#103a8a] py-20 text-white"
      >
        <span
          className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-[#fdb913]/20 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative mx-auto flex max-w-6xl flex-col gap-10 px-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="max-w-xl">
            <Eyebrow tone="dark" align="left">
              Restez informé
            </Eyebrow>
            <h2 id="newsletter-title" className="mt-4 text-4xl font-black uppercase leading-tight sm:text-5xl">
              Les actualités <span className="text-[#fdb913]">du Summit</span>
            </h2>
            <p className="mt-4 font-light text-white/80">
              Annonces des intervenants, ouverture des inscriptions et temps forts, directement dans votre boîte mail.
            </p>
          </div>
          <NewsletterForm />
        </div>
      </section>
    </div>
  );
}

export function SummitLoadingState() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center bg-white">
      <Loader2 className="h-6 w-6 animate-spin text-[#0b1f4d]" aria-label="Chargement" />
    </div>
  );
}
