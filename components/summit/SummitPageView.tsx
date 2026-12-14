"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  FileText,
  Linkedin,
  Loader2,
  Mail,
  MapPin,
  PlayCircle,
  Sparkles,
  Users,
} from "lucide-react";
import {
  SUMMIT_ACTIVITY_STATUSES,
  SUMMIT_PHASES,
  getSummitCurrentPhase,
  getSummitVideoEmbed,
  type SummitActivity,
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

const initialsOf = (name: string) =>
  name
    .replace(/^(S\. ?E\. ?M\.|Dr|Pr|Mme|M\.)\s+/i, "")
    .split(/\s+/)
    .filter(Boolean)
    .map((chunk) => chunk[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

// Horloge à la minute, lue uniquement côté client (null au rendu serveur → pas de décalage d'hydratation).
const subscribeMinute = (onChange: () => void) => {
  const timer = window.setInterval(onChange, 30_000);
  return () => window.clearInterval(timer);
};
const getMinuteSnapshot = () => Math.floor(Date.now() / 60_000) * 60_000;
const getServerMinuteSnapshot = () => null;

function useNow() {
  return useSyncExternalStore(subscribeMinute, getMinuteSnapshot, getServerMinuteSnapshot);
}

function useCountdown(startsAt: string, now: number | null) {
  return useMemo(() => {
    const start = new Date(startsAt);
    if (now === null || Number.isNaN(start.getTime())) return null;
    const diff = start.getTime() - now;
    if (diff <= 0) return null;
    const minutes = Math.floor(diff / 60_000);
    return {
      days: Math.floor(minutes / (60 * 24)),
      hours: Math.floor((minutes % (60 * 24)) / 60),
      minutes: minutes % 60,
    };
  }, [now, startsAt]);
}

function SectionTitle({ eyebrow, title, id }: { eyebrow: string; title: string; id: string }) {
  return (
    <div className="mb-8">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#0e6f5c]">{eyebrow}</p>
      <h2 id={id} className="mt-2 text-2xl font-bold text-[#0a2e4a] sm:text-3xl">
        {title}
      </h2>
    </div>
  );
}

function PhaseTabs({
  value,
  onChange,
  counts,
}: {
  value: SummitPhase | "all";
  onChange: (phase: SummitPhase | "all") => void;
  counts: Record<SummitPhase | "all", number>;
}) {
  const options: { value: SummitPhase | "all"; label: string }[] = [
    { value: "all", label: "Tout" },
    ...SUMMIT_PHASES.map((phase) => ({ value: phase.value, label: phase.shortLabel })),
  ];

  return (
    <div role="tablist" className="mb-6 flex flex-wrap gap-2">
      {options
        .filter((option) => option.value === "all" || counts[option.value] > 0)
        .map((option) => (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={value === option.value}
            onClick={() => onChange(option.value)}
            className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
              value === option.value
                ? "border-[#0e6f5c] bg-[#0e6f5c] text-white"
                : "border-[#0a2e4a]/15 bg-white text-[#0a2e4a]/75 hover:border-[#0e6f5c]/50"
            }`}
          >
            {option.label}
            <span className="ml-1.5 opacity-70">{counts[option.value]}</span>
          </button>
        ))}
    </div>
  );
}

function countByPhase<T extends { phase: SummitPhase }>(items: T[]) {
  return {
    all: items.length,
    before: items.filter((item) => item.phase === "before").length,
    during: items.filter((item) => item.phase === "during").length,
    after: items.filter((item) => item.phase === "after").length,
  };
}

function VideoCard({ video }: { video: SummitVideo }) {
  const embed = getSummitVideoEmbed(video.url);
  const phaseLabel = SUMMIT_PHASES.find((phase) => phase.value === video.phase)?.shortLabel;

  return (
    <article className="overflow-hidden rounded-2xl border border-[#0a2e4a]/10 bg-white shadow-sm">
      <div className="relative aspect-video bg-[#0a2e4a]">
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
      <div className="p-4">
        {phaseLabel && (
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#0e6f5c]">{phaseLabel}</span>
        )}
        {video.title && <h3 className="mt-1 font-semibold text-[#0a2e4a]">{video.title}</h3>}
        {video.description && (
          <p className="mt-1 whitespace-pre-line text-sm text-[#0a2e4a]/70">{video.description}</p>
        )}
      </div>
    </article>
  );
}

function ActivityItem({ activity }: { activity: SummitActivity }) {
  const statusLabel = SUMMIT_ACTIVITY_STATUSES.find((status) => status.value === activity.status)?.label;
  const isDone = activity.status === "done";

  return (
    <li className="relative pl-10">
      <span
        className={`absolute left-0 top-1 flex h-7 w-7 items-center justify-center rounded-full border-2 bg-white ${
          isDone ? "border-[#0e6f5c] text-[#0e6f5c]" : "border-[#0a2e4a]/20 text-[#0a2e4a]/40"
        }`}
        aria-hidden="true"
      >
        {isDone ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-3 w-3" />}
      </span>
      <div className="overflow-hidden rounded-2xl border border-[#0a2e4a]/10 bg-white shadow-sm sm:flex">
        {activity.imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={activity.imageUrl} alt="" className="h-44 w-full object-cover sm:h-auto sm:w-48" loading="lazy" />
        )}
        <div className="flex-1 p-5">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {activity.dateLabel && (
              <span className="inline-flex items-center gap-1 font-medium text-[#0a2e4a]/60">
                <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                {activity.dateLabel}
              </span>
            )}
            {statusLabel && (
              <span
                className={`rounded-full px-2 py-0.5 font-semibold ${
                  isDone
                    ? "bg-emerald-50 text-emerald-700"
                    : activity.status === "ongoing"
                      ? "bg-amber-50 text-amber-700"
                      : "bg-slate-100 text-slate-600"
                }`}
              >
                {statusLabel}
              </span>
            )}
          </div>
          <h3 className="mt-2 text-lg font-semibold text-[#0a2e4a]">{activity.title}</h3>
          {activity.description && (
            <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-[#0a2e4a]/70">{activity.description}</p>
          )}
          {activity.link && (
            <a
              href={activity.link}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-[#0e6f5c] hover:underline"
            >
              {activity.linkLabel || "En savoir plus"}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </li>
  );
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

export default function SummitPageView({ title, content, isPreview = false }: SummitPageViewProps) {
  const now = useNow();
  const countdown = useCountdown(content.startsAt, now);
  const phaseNow: SummitPhase = now === null ? "before" : getSummitCurrentPhase(content.startsAt, new Date(now));
  const [selectedActivityPhase, setActivityPhase] = useState<SummitPhase | "all" | null>(null);
  const [videoPhase, setVideoPhase] = useState<SummitPhase | "all">("all");

  const activityCounts = useMemo(() => countByPhase(content.activities), [content.activities]);
  const videoCounts = useMemo(() => countByPhase(content.videos), [content.videos]);

  // Par défaut, l'onglet des activités suit la phase en cours (avant / jour J / après).
  const activityPhase = selectedActivityPhase ?? (activityCounts[phaseNow] > 0 ? phaseNow : "all");

  const visibleActivities =
    activityPhase === "all" ? content.activities : content.activities.filter((a) => a.phase === activityPhase);
  const visibleVideos =
    videoPhase === "all" ? content.videos : content.videos.filter((v) => v.phase === videoPhase);
  const visibleGallery = content.gallery.filter((item) => item.imageUrl);
  const programmeGroups = groupProgramme(content.programme);

  const sections = [
    { id: "presentation", label: "Présentation", visible: Boolean(content.about || content.objectives.length) },
    { id: "programme", label: "Programme", visible: content.programme.length > 0 },
    { id: "intervenants", label: "Intervenants", visible: content.speakers.length > 0 },
    { id: "videos", label: "Vidéos", visible: content.videos.length > 0 },
    { id: "activites", label: "Activités", visible: content.activities.length > 0 },
    { id: "galerie", label: "Galerie", visible: visibleGallery.length > 0 || content.keyFigures.length > 0 },
    { id: "partenaires", label: "Partenaires", visible: content.partners.length > 0 },
    { id: "infos", label: "Infos pratiques", visible: content.practicalInfo.length > 0 || content.contacts.length > 0 },
  ].filter((section) => section.visible);

  const infoCards = [
    { icon: CalendarDays, label: "Date", value: content.dateLabel },
    { icon: Clock, label: "Horaires", value: content.timeLabel },
    { icon: MapPin, label: "Lieu", value: content.location },
    { icon: Users, label: "Participants", value: content.participants },
  ].filter((card) => card.value);

  return (
    <div className="bg-[#fdfef6]">
      {isPreview && (
        <div className="bg-amber-100 px-4 py-2 text-center text-sm font-medium text-amber-800">
          Aperçu : cette version n&apos;est pas encore publiée.
        </div>
      )}

      {/* ── Hero ── */}
      <section className="relative overflow-hidden bg-[#0a2e4a] text-white" aria-labelledby="summit-title">
        {content.heroImageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={content.heroImageUrl} alt="" className="absolute inset-0 h-full w-full object-cover opacity-25" />
        )}
        <div
          className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(16,185,129,0.25),transparent_45%),radial-gradient(circle_at_85%_75%,rgba(14,111,92,0.35),transparent_40%)]"
          aria-hidden="true"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-300">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>{title}</span>
            {content.edition && <span className="text-white/50">· {content.edition}</span>}
          </div>
          {content.theme && (
            <h1 id="summit-title" className="mt-5 max-w-4xl text-3xl font-bold leading-tight sm:text-5xl">
              « {content.theme} »
            </h1>
          )}
          {content.subtitle && <p className="mt-5 max-w-3xl text-lg text-white/80">{content.subtitle}</p>}

          <div className="mt-8 flex flex-wrap items-center gap-4">
            {content.registrationUrl && (
              <a
                href={content.registrationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-6 py-3 text-sm font-semibold text-[#0a2e4a] transition-colors hover:bg-emerald-400"
              >
                {content.registrationLabel || "S'inscrire"}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            )}
            {countdown && phaseNow === "before" && (
              <div className="flex items-center gap-3 rounded-full border border-white/15 bg-white/5 px-5 py-2.5 text-sm">
                <span className="text-white/60">J-</span>
                <span>
                  <strong className="text-lg">{countdown.days}</strong> j
                </span>
                <span>
                  <strong className="text-lg">{countdown.hours}</strong> h
                </span>
                <span>
                  <strong className="text-lg">{countdown.minutes}</strong> min
                </span>
              </div>
            )}
            {phaseNow === "during" && (
              <span className="rounded-full bg-red-500 px-4 py-2 text-sm font-semibold">C&apos;est aujourd&apos;hui !</span>
            )}
            {content.hashtag && <span className="text-sm font-semibold text-emerald-300">{content.hashtag}</span>}
          </div>

          {infoCards.length > 0 && (
            <dl className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {infoCards.map(({ icon: Icon, label, value }) => (
                <div key={label} className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
                  <dt className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white/50">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    {label}
                  </dt>
                  <dd className="mt-1.5 text-sm font-medium text-white">{value}</dd>
                </div>
              ))}
            </dl>
          )}
          {content.statusNote && <p className="mt-6 text-xs text-white/50">{content.statusNote}</p>}
        </div>
      </section>

      {/* ── Navigation interne ── */}
      {sections.length > 1 && (
        <nav
          aria-label="Sections de la page"
          className="sticky top-16 z-30 border-b border-[#0a2e4a]/10 bg-[#fdfef6]/95 backdrop-blur-sm"
        >
          <div className="mx-auto flex max-w-7xl gap-6 overflow-x-auto px-4 sm:px-6 lg:px-8">
            {sections.map((section) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                className="shrink-0 py-3 text-sm font-medium text-[#0a2e4a]/70 hover:text-[#0e6f5c]"
              >
                {section.label}
              </a>
            ))}
          </div>
        </nav>
      )}

      <div className="mx-auto max-w-7xl space-y-20 px-4 py-16 sm:px-6 lg:px-8">
        {/* ── Présentation ── */}
        {(content.about || content.objectives.length > 0) && (
          <section id="presentation" aria-labelledby="presentation-title" className="scroll-mt-32">
            <SectionTitle eyebrow="L'événement" title="Présentation" id="presentation-title" />
            <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
              <div className="space-y-6">
                {content.about && (
                  <p className="whitespace-pre-line text-base leading-relaxed text-[#0a2e4a]/80">{content.about}</p>
                )}
                {content.organizer && (
                  <p className="text-sm text-[#0a2e4a]/60">
                    <span className="font-semibold text-[#0a2e4a]">Organisateur :</span> {content.organizer}
                  </p>
                )}
                {content.patronName && (
                  <div className="flex items-center gap-4 rounded-2xl border border-[#0e6f5c]/20 bg-emerald-50/60 p-4">
                    {content.patronPhotoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={content.patronPhotoUrl} alt="" className="h-16 w-16 rounded-full object-cover" />
                    ) : (
                      <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#0e6f5c] text-lg font-bold text-white">
                        {initialsOf(content.patronName)}
                      </span>
                    )}
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#0e6f5c]">Marraine</p>
                      <p className="font-semibold text-[#0a2e4a]">{content.patronName}</p>
                      {content.patronRole && <p className="text-sm text-[#0a2e4a]/70">{content.patronRole}</p>}
                    </div>
                  </div>
                )}
              </div>
              {content.objectives.length > 0 && (
                <div className="rounded-2xl border border-[#0a2e4a]/10 bg-white p-6 shadow-sm">
                  <h3 className="font-semibold text-[#0a2e4a]">Objectifs</h3>
                  <ul className="mt-4 space-y-3">
                    {content.objectives.map((objective) => (
                      <li key={objective} className="flex gap-3 text-sm text-[#0a2e4a]/80">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0e6f5c]" aria-hidden="true" />
                        {objective}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </section>
        )}

        {/* ── Programme ── */}
        {content.programme.length > 0 && (
          <section id="programme" aria-labelledby="programme-title" className="scroll-mt-32">
            <SectionTitle eyebrow={content.dateLabel || "La journée"} title="Programme" id="programme-title" />
            <div className="space-y-8">
              {programmeGroups.map((group, groupIndex) => (
                <div key={`${group.block}-${groupIndex}`}>
                  {group.block && (
                    <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-[#0a2e4a]/50">
                      {group.block}
                    </h3>
                  )}
                  <ol className="divide-y divide-[#0a2e4a]/10 overflow-hidden rounded-2xl border border-[#0a2e4a]/10 bg-white shadow-sm">
                    {group.items.map((item, index) => (
                      <li key={`${item.time}-${index}`} className="grid gap-2 p-5 sm:grid-cols-[150px_1fr] sm:gap-6">
                        <span className="text-sm font-semibold text-[#0e6f5c]">{item.time}</span>
                        <div>
                          <p className="font-semibold text-[#0a2e4a]">{item.title}</p>
                          {item.description && (
                            <p className="mt-1 whitespace-pre-line text-sm text-[#0a2e4a]/70">{item.description}</p>
                          )}
                          {item.speakers && (
                            <p className="mt-2 text-sm text-[#0a2e4a]/60">
                              <Users className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
                              {item.speakers}
                            </p>
                          )}
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ── Intervenants ── */}
        {content.speakers.length > 0 && (
          <section id="intervenants" aria-labelledby="intervenants-title" className="scroll-mt-32">
            <SectionTitle eyebrow="Ils seront là" title="Intervenants" id="intervenants-title" />
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {content.speakers.map((speaker, index) => (
                <li
                  key={`${speaker.name}-${index}`}
                  className="flex gap-4 rounded-2xl border border-[#0a2e4a]/10 bg-white p-5 shadow-sm"
                >
                  {speaker.photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={speaker.photoUrl} alt="" className="h-16 w-16 shrink-0 rounded-full object-cover" />
                  ) : (
                    <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#0a2e4a] text-lg font-bold text-white">
                      {initialsOf(speaker.name)}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="font-semibold text-[#0a2e4a]">{speaker.name}</p>
                    {speaker.role && <p className="text-sm text-[#0a2e4a]/70">{speaker.role}</p>}
                    {speaker.organization && <p className="text-sm text-[#0a2e4a]/50">{speaker.organization}</p>}
                    {speaker.session && (
                      <p className="mt-2 text-xs font-semibold text-[#0e6f5c]">{speaker.session}</p>
                    )}
                    <div className="mt-2 flex items-center gap-3">
                      {speaker.toBeConfirmed && (
                        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                          À confirmer
                        </span>
                      )}
                      {speaker.linkedin && (
                        <a
                          href={speaker.linkedin}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`LinkedIn de ${speaker.name}`}
                          className="text-[#0a2e4a]/50 hover:text-[#0a66c2]"
                        >
                          <Linkedin className="h-4 w-4" />
                        </a>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* ── Vidéos ── */}
        {content.videos.length > 0 && (
          <section id="videos" aria-labelledby="videos-title" className="scroll-mt-32">
            <SectionTitle eyebrow="En images" title="Vidéos" id="videos-title" />
            <PhaseTabs value={videoPhase} onChange={setVideoPhase} counts={videoCounts} />
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {visibleVideos.map((video, index) => (
                <VideoCard key={`${video.url}-${index}`} video={video} />
              ))}
            </div>
          </section>
        )}

        {/* ── Activités ── */}
        {content.activities.length > 0 && (
          <section id="activites" aria-labelledby="activites-title" className="scroll-mt-32">
            <SectionTitle eyebrow="Avant, pendant, après" title="Activités autour du Summit" id="activites-title" />
            <PhaseTabs value={activityPhase} onChange={setActivityPhase} counts={activityCounts} />
            {visibleActivities.length === 0 ? (
              <p className="text-sm text-[#0a2e4a]/60">Aucune activité pour le moment.</p>
            ) : (
              <ol className="relative space-y-5 before:absolute before:bottom-2 before:left-[13px] before:top-2 before:w-0.5 before:bg-[#0a2e4a]/10">
                {visibleActivities.map((activity, index) => (
                  <ActivityItem key={`${activity.title}-${index}`} activity={activity} />
                ))}
              </ol>
            )}
          </section>
        )}

        {/* ── Galerie & chiffres clés ── */}
        {(visibleGallery.length > 0 || content.keyFigures.length > 0) && (
          <section id="galerie" aria-labelledby="galerie-title" className="scroll-mt-32">
            <SectionTitle eyebrow="Retour en images" title="Galerie" id="galerie-title" />
            {content.keyFigures.length > 0 && (
              <dl className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
                {content.keyFigures.map((figure, index) => (
                  <div
                    key={`${figure.label}-${index}`}
                    className="rounded-2xl border border-[#0a2e4a]/10 bg-white p-5 text-center shadow-sm"
                  >
                    <dd className="text-3xl font-bold text-[#0e6f5c]">{figure.value}</dd>
                    <dt className="mt-1 text-sm text-[#0a2e4a]/70">{figure.label}</dt>
                  </div>
                ))}
              </dl>
            )}
            {visibleGallery.length > 0 && (
              <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
                {visibleGallery.map((item, index) => (
                  <li key={`${item.imageUrl}-${index}`} className="group relative overflow-hidden rounded-xl">
                    <a href={item.imageUrl} target="_blank" rel="noopener noreferrer">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.imageUrl}
                        alt={item.caption}
                        loading="lazy"
                        className="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      {item.caption && (
                        <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-3 text-xs text-white">
                          {item.caption}
                        </span>
                      )}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {/* ── Partenaires ── */}
        {content.partners.length > 0 && (
          <section id="partenaires" aria-labelledby="partenaires-title" className="scroll-mt-32">
            <SectionTitle eyebrow="Ils nous soutiennent" title="Partenaires" id="partenaires-title" />
            <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {content.partners.map((partner, index) => {
                const inner = (
                  <>
                    {partner.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={partner.logoUrl} alt={partner.name} className="h-14 w-full object-contain" />
                    ) : (
                      <span className="text-center font-semibold text-[#0a2e4a]">{partner.name}</span>
                    )}
                    {partner.category && (
                      <span className="mt-2 text-[11px] uppercase tracking-wider text-[#0a2e4a]/50">
                        {partner.category}
                      </span>
                    )}
                  </>
                );
                const className =
                  "flex h-full flex-col items-center justify-center rounded-2xl border border-[#0a2e4a]/10 bg-white p-5 shadow-sm";
                return (
                  <li key={`${partner.name}-${index}`}>
                    {partner.url ? (
                      <a
                        href={partner.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${className} transition-shadow hover:shadow-md`}
                      >
                        {inner}
                      </a>
                    ) : (
                      <div className={className}>{inner}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {/* ── Infos pratiques ── */}
        {(content.practicalInfo.length > 0 || content.contacts.length > 0 || content.documents.length > 0) && (
          <section id="infos" aria-labelledby="infos-title" className="scroll-mt-32">
            <SectionTitle eyebrow="Pour venir" title="Informations pratiques" id="infos-title" />
            <div className="grid gap-6 lg:grid-cols-2">
              {content.practicalInfo.length > 0 && (
                <ul className="space-y-3 rounded-2xl border border-[#0a2e4a]/10 bg-white p-6 shadow-sm">
                  {content.practicalInfo.map((info) => (
                    <li key={info} className="flex gap-3 text-sm text-[#0a2e4a]/80">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0e6f5c]" aria-hidden="true" />
                      {info}
                    </li>
                  ))}
                </ul>
              )}
              <div className="space-y-4">
                {content.contacts.length > 0 && (
                  <div className="rounded-2xl border border-[#0a2e4a]/10 bg-white p-6 shadow-sm">
                    <h3 className="font-semibold text-[#0a2e4a]">Contacts</h3>
                    <ul className="mt-4 space-y-3">
                      {content.contacts.map((contact) => (
                        <li key={`${contact.name}-${contact.email}`} className="text-sm">
                          <p className="font-medium text-[#0a2e4a]">{contact.name}</p>
                          {contact.role && <p className="text-[#0a2e4a]/60">{contact.role}</p>}
                          {contact.email && (
                            <a
                              href={`mailto:${contact.email}`}
                              className="mt-0.5 inline-flex items-center gap-1 text-[#0e6f5c] hover:underline"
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
                  <div className="rounded-2xl border border-[#0a2e4a]/10 bg-white p-6 shadow-sm">
                    <h3 className="font-semibold text-[#0a2e4a]">Documents</h3>
                    <ul className="mt-4 space-y-2">
                      {content.documents.map((doc) => (
                        <li key={`${doc.title}-${doc.url}`}>
                          <a
                            href={doc.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 text-sm font-medium text-[#0e6f5c] hover:underline"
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
          </section>
        )}
      </div>
    </div>
  );
}

export function SummitLoadingState() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center bg-[#fdfef6]">
      <Loader2 className="h-6 w-6 animate-spin text-[#0e6f5c]" aria-label="Chargement" />
    </div>
  );
}
