// Modèle de contenu de la page SAIEN Summit + contenu par défaut (1re édition, 30 janvier 2027).
// Le back stocke ce contenu tel quel (JSON) : on peut ajouter des champs ici sans migration.

export type SummitPhase = "before" | "during" | "after";

export const SUMMIT_PHASES: { value: SummitPhase; label: string; shortLabel: string }[] = [
  { value: "before", label: "Avant l'événement", shortLabel: "Avant" },
  { value: "during", label: "Le jour J", shortLabel: "Jour J" },
  { value: "after", label: "Après l'événement", shortLabel: "Après" },
];

export type SummitActivityStatus = "planned" | "ongoing" | "done";

export const SUMMIT_ACTIVITY_STATUSES: { value: SummitActivityStatus; label: string }[] = [
  { value: "planned", label: "À venir" },
  { value: "ongoing", label: "En cours" },
  { value: "done", label: "Réalisé" },
];

export type SummitVideo = {
  title: string;
  /** Lien YouTube, Google Drive, Vimeo ou fichier vidéo direct (.mp4/.webm). */
  url: string;
  description: string;
  phase: SummitPhase;
};

export type SummitActivity = {
  title: string;
  description: string;
  /** Libellé libre : « 1er décembre 2026 », « Décembre – mi-janvier »... */
  dateLabel: string;
  phase: SummitPhase;
  status: SummitActivityStatus;
  imageUrl: string;
  link: string;
  linkLabel: string;
};

export type SummitProgrammeItem = {
  time: string;
  title: string;
  description: string;
  speakers: string;
  /** Regroupement visuel : « Matinée · Présentations »... */
  block: string;
};

export type SummitSpeaker = {
  name: string;
  role: string;
  organization: string;
  session: string;
  photoUrl: string;
  linkedin: string;
  toBeConfirmed: boolean;
};

export type SummitPartner = {
  name: string;
  logoUrl: string;
  url: string;
  category: string;
};

export type SummitGalleryItem = {
  imageUrl: string;
  caption: string;
  phase: SummitPhase;
};

export type SummitKeyFigure = {
  value: string;
  label: string;
};

export type SummitContact = {
  name: string;
  role: string;
  email: string;
};

export type SummitDocument = {
  title: string;
  url: string;
};

export type SummitContent = {
  edition: string;
  theme: string;
  subtitle: string;
  statusNote: string;
  /** Date ISO de début (compte à rebours, passage auto en mode « après »). */
  startsAt: string;
  dateLabel: string;
  timeLabel: string;
  location: string;
  organizer: string;
  participants: string;
  hashtag: string;
  heroImageUrl: string;
  registrationUrl: string;
  registrationLabel: string;
  patronName: string;
  patronRole: string;
  patronPhotoUrl: string;
  about: string;
  objectives: string[];
  programme: SummitProgrammeItem[];
  speakers: SummitSpeaker[];
  videos: SummitVideo[];
  activities: SummitActivity[];
  gallery: SummitGalleryItem[];
  keyFigures: SummitKeyFigure[];
  partners: SummitPartner[];
  documents: SummitDocument[];
  practicalInfo: string[];
  contacts: SummitContact[];
};

export type SummitStatus = "draft" | "published";

export type SummitPageData = {
  slug: string;
  title: string;
  status: SummitStatus;
  current: boolean;
  content: SummitContent;
  updatedAt: string | null;
};

// ── Fabriques d'éléments vides (utilisées par l'admin) ──────────────────────

export const emptySummitVideo = (): SummitVideo => ({ title: "", url: "", description: "", phase: "before" });

export const emptySummitActivity = (phase: SummitPhase = "before"): SummitActivity => ({
  title: "",
  description: "",
  dateLabel: "",
  phase,
  status: "planned",
  imageUrl: "",
  link: "",
  linkLabel: "",
});

export const emptySummitProgrammeItem = (): SummitProgrammeItem => ({
  time: "",
  title: "",
  description: "",
  speakers: "",
  block: "",
});

export const emptySummitSpeaker = (): SummitSpeaker => ({
  name: "",
  role: "",
  organization: "",
  session: "",
  photoUrl: "",
  linkedin: "",
  toBeConfirmed: false,
});

export const emptySummitPartner = (): SummitPartner => ({ name: "", logoUrl: "", url: "", category: "" });
export const emptySummitGalleryItem = (): SummitGalleryItem => ({ imageUrl: "", caption: "", phase: "during" });
export const emptySummitKeyFigure = (): SummitKeyFigure => ({ value: "", label: "" });
export const emptySummitContact = (): SummitContact => ({ name: "", role: "", email: "" });
export const emptySummitDocument = (): SummitDocument => ({ title: "", url: "" });

// ── Contenu par défaut, repris des documents de préparation (fiche programme, stratégie de com) ──

export const DEFAULT_SUMMIT_SLUG = "2027";

export const DEFAULT_SUMMIT_CONTENT: SummitContent = {
  edition: "1re édition",
  theme: "Qui façonne l'IA façonne l'avenir",
  subtitle:
    "Mobiliser l'excellence de la diaspora pour l'essor de l'Intelligence Artificielle au Sénégal et en Afrique",
  statusNote: "Programme provisoire : les horaires et séquences peuvent encore évoluer.",
  startsAt: "2027-01-30T09:00:00+01:00",
  dateLabel: "Samedi 30 janvier 2027",
  timeLabel: "09h00 – 17h00 (accueil dès 09h00)",
  location: "Ambassade du Sénégal en France, Paris",
  organizer: "SAIEN – Senegalese Artificial Intelligence Excellence Network",
  participants: "Environ 50 personnes, sur invitation, majoritairement experts de l'IA",
  hashtag: "#SAIENSummit2027",
  heroImageUrl: "",
  registrationUrl: "",
  registrationLabel: "Demander une invitation",
  patronName: "Dr Awa Bousso DRAMÉ",
  patronRole: "Invitée d'honneur, membre du Groupe scientifique indépendant de l'ONU sur l'IA",
  patronPhotoUrl: "",
  about:
    "SAIEN fédère les talents sénégalais de l'intelligence artificielle, en particulier ceux de la diaspora, à travers la formation, le mentorat, la sensibilisation et la vulgarisation de l'IA.\n\nLe SAIEN Summit, sa première rencontre de référence, réunit chercheurs, ingénieurs, entrepreneurs et décideurs pour analyser les enjeux de l'IA pour le Sénégal et l'Afrique, identifier les leviers par lesquels la diaspora peut y contribuer, valoriser les projets de la communauté et susciter des engagements autour de la feuille de route du réseau.",
  objectives: [
    "Analyser les enjeux de l'IA pour le Sénégal et l'Afrique",
    "Identifier les leviers par lesquels la diaspora peut contribuer à l'essor de l'IA",
    "Valoriser les projets et startups de la communauté",
    "Susciter des engagements autour de la feuille de route de SAIEN",
  ],
  programme: [
    {
      block: "Matinée · Présentations",
      time: "09h00 – 09h30",
      title: "Accueil des participants et petit-déjeuner",
      description: "",
      speakers: "",
    },
    {
      block: "Matinée · Présentations",
      time: "09h30 – 10h00",
      title: "Ouverture institutionnelle",
      description: "Mot d'accueil de SAIEN.",
      speakers: "S. E. M. l'ambassadeur Baye Moctar DIOP & autres autorités invitées (à confirmer)",
    },
    {
      block: "Matinée · Présentations",
      time: "10h00 – 11h00",
      title: "Conférence inaugurale",
      description:
        "« De la diaspora au Sénégal : comment l'IA peut connecter les idées, les expertises et les opportunités »",
      speakers: "Dr Awa Bousso DRAMÉ",
    },
    {
      block: "Matinée · Présentations",
      time: "11h15 – 12h30",
      title: "Vitrine des projets et startups de la communauté & partenaires",
      description: "Lauréats de l'appel à projets et partenaires issus de l'appel à manifestation d'intérêt.",
      speakers: "",
    },
    {
      block: "Après-midi · Réflexion",
      time: "14h00 – 15h00",
      title: "Table ronde",
      description:
        "Souveraineté numérique, entrepreneuriat depuis la diaspora, enjeux de l'IA pour le Sénégal et l'Afrique.",
      speakers: "Panélistes en cours de confirmation",
    },
    {
      block: "Après-midi · Réflexion",
      time: "15h05 – 15h45",
      title: "Présentation de SAIEN et de sa feuille de route",
      description: "",
      speakers: "Serigne Rawane DIOP, Président-fondateur",
    },
    {
      block: "Après-midi · Réflexion",
      time: "16h00 – 17h00",
      title: "Conférence de clôture",
      description: "",
      speakers: "Pr Moustapha CISSÉ, Ibrahima Nour Eddine DIAGNE et autres intervenants (à confirmer)",
    },
  ],
  speakers: [
    {
      name: "Dr Awa Bousso DRAMÉ",
      role: "Marraine · membre du Groupe scientifique international sur l'IA de l'ONU",
      organization: "",
      session: "Conférence inaugurale",
      photoUrl: "",
      linkedin: "",
      toBeConfirmed: false,
    },
    {
      name: "S. E. M. Baye Moctar DIOP",
      role: "Ambassadeur du Sénégal en France",
      organization: "Ambassade du Sénégal en France",
      session: "Ouverture institutionnelle",
      photoUrl: "",
      linkedin: "",
      toBeConfirmed: true,
    },
    {
      name: "Serigne Rawane DIOP",
      role: "Président-fondateur",
      organization: "SAIEN",
      session: "Présentation de SAIEN et de sa feuille de route",
      photoUrl: "",
      linkedin: "",
      toBeConfirmed: false,
    },
    {
      name: "Pr Moustapha CISSÉ",
      role: "TIME100 AI",
      organization: "",
      session: "Conférence de clôture",
      photoUrl: "",
      linkedin: "",
      toBeConfirmed: true,
    },
    {
      name: "Ibrahima Nour Eddine DIAGNE",
      role: "CEFACT-ONU",
      organization: "",
      session: "Conférence de clôture",
      photoUrl: "",
      linkedin: "",
      toBeConfirmed: true,
    },
  ],
  videos: [],
  activities: [
    {
      phase: "before",
      status: "planned",
      dateLabel: "Fin novembre – début décembre 2026",
      title: "Teaser « Save the date »",
      description: "Visuel ou courte vidéo annonçant la date, le lieu et le thème du Summit.",
      imageUrl: "",
      link: "",
      linkLabel: "",
    },
    {
      phase: "before",
      status: "planned",
      dateLabel: "Fin novembre – début décembre 2026",
      title: "Appel à manifestation d'intérêt et appel à projets",
      description:
        "Entreprises, institutions, startups et porteurs de projets sont invités à s'associer à l'événement et à présenter leurs projets lors de la vitrine.",
      imageUrl: "",
      link: "",
      linkLabel: "",
    },
    {
      phase: "before",
      status: "planned",
      dateLabel: "Début décembre 2026",
      title: "Révélation de l'identité visuelle",
      description: "Logo, affiche officielle et hashtag de l'événement.",
      imageUrl: "",
      link: "",
      linkLabel: "",
    },
    {
      phase: "before",
      status: "planned",
      dateLabel: "Décembre 2026",
      title: "SAIEN en 60 secondes",
      description: "Qui nous sommes, pourquoi l'IA au Sénégal et dans la diaspora, pourquoi ce Summit.",
      imageUrl: "",
      link: "",
      linkLabel: "",
    },
    {
      phase: "before",
      status: "planned",
      dateLabel: "Décembre 2026 – mi-janvier 2027",
      title: "Série « Ils seront là »",
      description: "Portraits des intervenants, partenaires et porteurs de projets, un par publication.",
      imageUrl: "",
      link: "",
      linkLabel: "",
    },
    {
      phase: "before",
      status: "planned",
      dateLabel: "Décembre 2026 – mi-janvier 2027",
      title: "Témoignages « Pourquoi j'ai rejoint SAIEN »",
      description: "Paroles de membres du réseau et interviews courtes.",
      imageUrl: "",
      link: "",
      linkLabel: "",
    },
    {
      phase: "before",
      status: "planned",
      dateLabel: "Mi-janvier 2027",
      title: "Compte à rebours",
      description: "J-14, J-7, J-3, J-1 : rappel du programme et des informations pratiques.",
      imageUrl: "",
      link: "",
      linkLabel: "",
    },
    {
      phase: "during",
      status: "planned",
      dateLabel: "30 janvier 2027",
      title: "Direct et stories toute la journée",
      description: "Suivez les temps forts du Summit en direct sur nos réseaux.",
      imageUrl: "",
      link: "",
      linkLabel: "",
    },
    {
      phase: "during",
      status: "planned",
      dateLabel: "30 janvier 2027",
      title: "Micro-trottoirs « Que pensez-vous de l'IA ? »",
      description: "Les participants partagent leur vision de l'IA pour le Sénégal et l'Afrique.",
      imageUrl: "",
      link: "",
      linkLabel: "",
    },
    {
      phase: "after",
      status: "planned",
      dateLabel: "Février 2027",
      title: "Vidéo récap (after movie)",
      description: "Les meilleurs moments de la journée en une minute.",
      imageUrl: "",
      link: "",
      linkLabel: "",
    },
    {
      phase: "after",
      status: "planned",
      dateLabel: "Février 2027",
      title: "Galerie photos et chiffres clés",
      description: "Participants, intervenants, projets présentés et partenaires mobilisés.",
      imageUrl: "",
      link: "",
      linkLabel: "",
    },
    {
      phase: "after",
      status: "planned",
      dateLabel: "Février 2027",
      title: "Remerciements et suite",
      description:
        "Remerciements aux partenaires, intervenants et bénévoles, et annonce des prochains rendez-vous de SAIEN.",
      imageUrl: "",
      link: "",
      linkLabel: "",
    },
  ],
  gallery: [],
  keyFigures: [],
  partners: [],
  documents: [],
  practicalInfo: [
    "Participation sur invitation uniquement ; inscription nominative obligatoire (sécurité de l'Ambassade), pièce d'identité requise le jour J.",
    "Interventions en français. Le détail des intervenants et des sujets sera communiqué dès leur confirmation.",
  ],
  contacts: [
    { name: "Serigne Rawane DIOP", role: "Président-fondateur de SAIEN", email: "s.rawane.diop@saien.org" },
    { name: "Sidy Mouhamed DIENG", role: "Secrétaire Général", email: "s.mohamed.dieng@saien.org" },
  ],
};

export const DEFAULT_SUMMIT_PAGE: SummitPageData = {
  slug: DEFAULT_SUMMIT_SLUG,
  title: "SAIEN Summit 2027",
  status: "published",
  current: true,
  content: DEFAULT_SUMMIT_CONTENT,
  updatedAt: null,
};

// ── Normalisation (contenu partiel venant de l'API → contenu complet) ──────

const asString = (value: unknown) => (typeof value === "string" ? value : "");
const asPhase = (value: unknown, fallback: SummitPhase): SummitPhase =>
  value === "before" || value === "during" || value === "after" ? value : fallback;
const asArray = (value: unknown): Record<string, unknown>[] =>
  Array.isArray(value) ? value.filter((item) => item && typeof item === "object") : [];
const asStringArray = (value: unknown) =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];

export function normalizeSummitContent(raw: unknown): SummitContent {
  const source = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const str = (key: keyof SummitContent) => asString(source[key]);

  return {
    edition: str("edition"),
    theme: str("theme"),
    subtitle: str("subtitle"),
    statusNote: str("statusNote"),
    startsAt: str("startsAt"),
    dateLabel: str("dateLabel"),
    timeLabel: str("timeLabel"),
    location: str("location"),
    organizer: str("organizer"),
    participants: str("participants"),
    hashtag: str("hashtag"),
    heroImageUrl: str("heroImageUrl"),
    registrationUrl: str("registrationUrl"),
    registrationLabel: str("registrationLabel"),
    patronName: str("patronName"),
    patronRole: str("patronRole"),
    patronPhotoUrl: str("patronPhotoUrl"),
    about: str("about"),
    objectives: asStringArray(source.objectives),
    programme: asArray(source.programme).map((item) => ({
      time: asString(item.time),
      title: asString(item.title),
      description: asString(item.description),
      speakers: asString(item.speakers),
      block: asString(item.block),
    })),
    speakers: asArray(source.speakers).map((item) => ({
      name: asString(item.name),
      role: asString(item.role),
      organization: asString(item.organization),
      session: asString(item.session),
      photoUrl: asString(item.photoUrl),
      linkedin: asString(item.linkedin),
      toBeConfirmed: item.toBeConfirmed === true,
    })),
    videos: asArray(source.videos).map((item) => ({
      title: asString(item.title),
      url: asString(item.url),
      description: asString(item.description),
      phase: asPhase(item.phase, "before"),
    })),
    activities: asArray(source.activities).map((item) => ({
      title: asString(item.title),
      description: asString(item.description),
      dateLabel: asString(item.dateLabel),
      phase: asPhase(item.phase, "before"),
      status: item.status === "ongoing" || item.status === "done" ? item.status : "planned",
      imageUrl: asString(item.imageUrl),
      link: asString(item.link),
      linkLabel: asString(item.linkLabel),
    })),
    gallery: asArray(source.gallery).map((item) => ({
      imageUrl: asString(item.imageUrl),
      caption: asString(item.caption),
      phase: asPhase(item.phase, "during"),
    })),
    keyFigures: asArray(source.keyFigures).map((item) => ({
      value: asString(item.value),
      label: asString(item.label),
    })),
    partners: asArray(source.partners).map((item) => ({
      name: asString(item.name),
      logoUrl: asString(item.logoUrl),
      url: asString(item.url),
      category: asString(item.category),
    })),
    documents: asArray(source.documents).map((item) => ({
      title: asString(item.title),
      url: asString(item.url),
    })),
    practicalInfo: asStringArray(source.practicalInfo),
    contacts: asArray(source.contacts).map((item) => ({
      name: asString(item.name),
      role: asString(item.role),
      email: asString(item.email),
    })),
  };
}

// ── Vidéos : détection du fournisseur et URL d'intégration ─────────────────

export type SummitVideoEmbed =
  | { kind: "iframe"; src: string }
  | { kind: "file"; src: string }
  | { kind: "link"; src: string };

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;

export function getYoutubeId(value: string): string | null {
  const trimmed = value.trim();
  if (YOUTUBE_ID.test(trimmed)) return trimmed;

  try {
    const url = new URL(trimmed);
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    if (host === "youtu.be") {
      const candidate = url.pathname.replace(/^\//, "").split("/")[0];
      return YOUTUBE_ID.test(candidate) ? candidate : null;
    }
    if (host.endsWith("youtube.com") || host.endsWith("youtube-nocookie.com")) {
      const byQuery = url.searchParams.get("v");
      if (byQuery && YOUTUBE_ID.test(byQuery)) return byQuery;
      const parts = url.pathname.split("/").filter(Boolean);
      const index = parts.findIndex((part) => part === "embed" || part === "shorts" || part === "live");
      if (index >= 0 && parts[index + 1] && YOUTUBE_ID.test(parts[index + 1])) return parts[index + 1];
    }
  } catch {
    return null;
  }
  return null;
}

export function getSummitVideoEmbed(rawUrl: string): SummitVideoEmbed | null {
  const value = rawUrl.trim();
  if (!value) return null;

  const youtubeId = getYoutubeId(value);
  if (youtubeId) return { kind: "iframe", src: `https://www.youtube-nocookie.com/embed/${youtubeId}` };

  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase().replace(/^www\./, "");

    if (host === "drive.google.com") {
      const match = url.pathname.match(/\/file\/d\/([^/]+)/);
      const id = match?.[1] ?? url.searchParams.get("id");
      if (id) return { kind: "iframe", src: `https://drive.google.com/file/d/${id}/preview` };
    }

    if (host === "vimeo.com" || host === "player.vimeo.com") {
      const id = url.pathname.split("/").filter(Boolean).find((part) => /^\d+$/.test(part));
      if (id) return { kind: "iframe", src: `https://player.vimeo.com/video/${id}` };
    }

    if (/\.(mp4|webm|ogg|mov)$/i.test(url.pathname)) return { kind: "file", src: value };

    return { kind: "link", src: value };
  } catch {
    return null;
  }
}

/** Détermine la phase courante d'après la date de début (l'événement dure une journée). */
export function getSummitCurrentPhase(startsAt: string, now: Date = new Date()): SummitPhase {
  const start = new Date(startsAt);
  if (Number.isNaN(start.getTime())) return "before";
  const startOfDay = new Date(start);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000);
  if (now < startOfDay) return "before";
  if (now < endOfDay) return "during";
  return "after";
}
