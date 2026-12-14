"use client";

import { useEffect, useMemo, useState } from "react";
import { Eye, EyeOff, ExternalLink, Loader2, Plus, RotateCcw, Save, Trash2 } from "lucide-react";
import { ApiClientError } from "@/lib/api/client";
import {
  deleteSummitPage,
  getSummitPageForAdmin,
  listSummitPagesForAdmin,
  uploadSummitImage,
  uploadSummitVideo,
  upsertSummitPage,
  type SummitPageSummary,
} from "@/lib/api/summit";
import {
  DEFAULT_SUMMIT_CONTENT,
  DEFAULT_SUMMIT_SLUG,
  SUMMIT_ACTIVITY_STATUSES,
  SUMMIT_PHASES,
  emptySummitActivity,
  emptySummitContact,
  emptySummitDocument,
  emptySummitGalleryItem,
  emptySummitKeyFigure,
  emptySummitPartner,
  emptySummitProgrammeItem,
  emptySummitSpeaker,
  emptySummitVideo,
  getSummitVideoEmbed,
  type SummitContent,
  type SummitPhase,
  type SummitStatus,
} from "@/lib/summit-data";
import SummitPageView from "@/components/summit/SummitPageView";
import {
  ListEditor,
  SectionCard,
  SelectInput,
  StringListEditor,
  TextArea,
  TextInput,
  UploadInput,
} from "@/components/admin/summit/SummitFormFields";

type FormState = {
  slug: string;
  title: string;
  status: SummitStatus;
  current: boolean;
  content: SummitContent;
};

const NEW_EDITION = "__new__";

const cloneDefaultContent = (): SummitContent => structuredClone(DEFAULT_SUMMIT_CONTENT);

const defaultForm = (): FormState => ({
  slug: DEFAULT_SUMMIT_SLUG,
  title: "SAIEN Summit 2027",
  status: "draft",
  current: true,
  content: cloneDefaultContent(),
});

const normalizeErrorMessage = (error: unknown, fallback: string) => {
  if (error instanceof ApiClientError || (error instanceof Error && error.message)) return error.message;
  return fallback;
};

const PHASE_OPTIONS = SUMMIT_PHASES.map((phase) => ({ value: phase.value, label: phase.label }));

/** ISO → valeur d'un input datetime-local (heure locale du navigateur). */
const isoToLocalInput = (iso: string) => {
  const date = new Date(iso);
  if (!iso || Number.isNaN(date.getTime())) return "";
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const localInputToIso = (value: string) => {
  const date = new Date(value);
  return value && !Number.isNaN(date.getTime()) ? date.toISOString() : "";
};

const uploadImage = async (file: File) => (await uploadSummitImage(file)).url;
const uploadVideo = async (file: File) => (await uploadSummitVideo(file)).url;

/** Retire les lignes vides avant enregistrement. */
function cleanContent(content: SummitContent): SummitContent {
  const filled = (value: string) => value.trim().length > 0;
  return {
    ...content,
    objectives: content.objectives.filter(filled),
    practicalInfo: content.practicalInfo.filter(filled),
    programme: content.programme.filter((item) => filled(item.title) || filled(item.time)),
    speakers: content.speakers.filter((item) => filled(item.name)),
    videos: content.videos.filter((item) => filled(item.url)),
    activities: content.activities.filter((item) => filled(item.title)),
    gallery: content.gallery.filter((item) => filled(item.imageUrl)),
    keyFigures: content.keyFigures.filter((item) => filled(item.value) || filled(item.label)),
    partners: content.partners.filter((item) => filled(item.name) || filled(item.logoUrl)),
    documents: content.documents.filter((item) => filled(item.url)),
    contacts: content.contacts.filter((item) => filled(item.name) || filled(item.email)),
  };
}

export default function AdminSummitPage() {
  const [editions, setEditions] = useState<SummitPageSummary[]>([]);
  const [selected, setSelected] = useState<string>(NEW_EDITION);
  const [form, setForm] = useState<FormState>(defaultForm);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [activityFilter, setActivityFilter] = useState<SummitPhase | "all">("all");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const isNew = selected === NEW_EDITION;
  const content = form.content;
  const setContent = (patch: Partial<SummitContent>) =>
    setForm((previous) => ({ ...previous, content: { ...previous.content, ...patch } }));

  const loadEdition = async (slug: string) => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const page = await getSummitPageForAdmin(slug);
      setForm({ slug: page.slug, title: page.title, status: page.status, current: page.current, content: page.content });
      setSelected(page.slug);
    } catch (error) {
      setErrorMessage(normalizeErrorMessage(error, "Impossible de charger cette édition."));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let isCancelled = false;

    async function init() {
      try {
        const list = await listSummitPagesForAdmin();
        if (isCancelled) return;
        setEditions(list);
        const initial = list.find((edition) => edition.current) ?? list[0];
        if (initial) {
          const page = await getSummitPageForAdmin(initial.slug);
          if (isCancelled) return;
          setForm({ slug: page.slug, title: page.title, status: page.status, current: page.current, content: page.content });
          setSelected(page.slug);
        }
      } catch (error) {
        if (!isCancelled) {
          setErrorMessage(normalizeErrorMessage(error, "Impossible de charger les pages Summit depuis la base."));
        }
      } finally {
        if (!isCancelled) setIsLoading(false);
      }
    }

    void init();
    return () => {
      isCancelled = true;
    };
  }, []);

  const onSelectEdition = (value: string) => {
    setSuccessMessage(null);
    if (value === NEW_EDITION) {
      setSelected(NEW_EDITION);
      setForm({ ...defaultForm(), slug: "", title: "SAIEN Summit", current: editions.length === 0 });
      return;
    }
    void loadEdition(value);
  };

  const onSave = async (statusOverride?: SummitStatus) => {
    setErrorMessage(null);
    setSuccessMessage(null);

    const slug = form.slug.trim().toLowerCase();
    if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) {
      setErrorMessage("Identifiant (slug) invalide : minuscules, chiffres et tirets, ex. « 2027 ».");
      return;
    }
    if (!form.title.trim()) {
      setErrorMessage("Le titre est obligatoire.");
      return;
    }
    if (isNew && editions.some((edition) => edition.slug === slug)) {
      setErrorMessage(`Une édition « ${slug} » existe déjà.`);
      return;
    }

    setIsSaving(true);
    try {
      const saved = await upsertSummitPage({
        slug,
        title: form.title.trim(),
        status: statusOverride ?? form.status,
        current: form.current,
        content: cleanContent(form.content),
      });
      setForm({ slug: saved.slug, title: saved.title, status: saved.status, current: saved.current, content: saved.content });
      setSelected(saved.slug);
      setEditions(await listSummitPagesForAdmin());
      setSuccessMessage(saved.status === "published" ? "Page enregistrée et publiée." : "Brouillon enregistré.");
    } catch (error) {
      setErrorMessage(normalizeErrorMessage(error, "Impossible d'enregistrer la page Summit."));
    } finally {
      setIsSaving(false);
    }
  };

  const onDelete = async () => {
    if (isNew) return;
    if (!window.confirm(`Supprimer définitivement la page « ${form.title} » ?`)) return;
    setErrorMessage(null);
    try {
      await deleteSummitPage(form.slug);
      const list = await listSummitPagesForAdmin();
      setEditions(list);
      setSuccessMessage("Page supprimée.");
      if (list[0]) {
        await loadEdition(list[0].slug);
      } else {
        setSelected(NEW_EDITION);
        setForm(defaultForm());
      }
    } catch (error) {
      setErrorMessage(normalizeErrorMessage(error, "Impossible de supprimer la page."));
    }
  };

  const onResetContent = () => {
    if (!window.confirm("Remplacer tout le contenu par le contenu par défaut (programme du 30 janvier 2027) ?")) return;
    setContent(cloneDefaultContent());
  };

  const filteredActivityIndexes = useMemo(
    () =>
      content.activities
        .map((activity, index) => ({ activity, index }))
        .filter(({ activity }) => activityFilter === "all" || activity.phase === activityFilter),
    [content.activities, activityFilter],
  );

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <Loader2 className="h-4 w-4 animate-spin" /> Chargement de la page Summit...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      {/* ── Barre d'actions ── */}
      <div className="sticky top-0 z-20 -mx-3 flex flex-wrap items-end gap-3 border-b border-gray-200 bg-[#F8FAFC]/95 px-3 py-3 backdrop-blur sm:-mx-4 sm:px-4 lg:-mx-8 lg:px-8">
        <label className="block min-w-[200px]">
          <span className="mb-1 block text-xs font-semibold text-gray-600">Édition</span>
          <select
            value={selected}
            onChange={(event) => onSelectEdition(event.target.value)}
            className="h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm"
          >
            {editions.map((edition) => (
              <option key={edition.slug} value={edition.slug}>
                {edition.title} {edition.current ? "★" : ""} ({edition.status === "published" ? "publiée" : "brouillon"})
              </option>
            ))}
            <option value={NEW_EDITION}>+ Nouvelle édition</option>
          </select>
        </label>

        <div className="ml-auto flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowPreview((value) => !value)}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-700 hover:bg-gray-50"
          >
            {showPreview ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            {showPreview ? "Masquer l'aperçu" : "Aperçu"}
          </button>
          {!isNew && form.status === "published" && (
            <a
              href={form.current ? "/summit" : `/summit/${form.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-700 hover:bg-gray-50"
            >
              <ExternalLink className="h-4 w-4" /> Voir en ligne
            </a>
          )}
          <button
            type="button"
            onClick={() => void onSave("draft")}
            disabled={isSaving}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60"
          >
            <Save className="h-4 w-4" /> {form.status === "published" ? "Repasser en brouillon" : "Enregistrer le brouillon"}
          </button>
          <button
            type="button"
            onClick={() => void onSave("published")}
            disabled={isSaving}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#16A34A] px-4 text-sm font-semibold text-white hover:bg-[#15803D] disabled:opacity-60"
          >
            {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            {form.status === "published" ? "Enregistrer et publier" : "Publier"}
          </button>
        </div>
      </div>

      {errorMessage && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{errorMessage}</p>
      )}
      {successMessage && (
        <p className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">{successMessage}</p>
      )}
      {editions.length === 0 && (
        <p className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
          Aucune page Summit en base : le formulaire est pré-rempli avec le programme provisoire du 30 janvier 2027.
          Tant qu&apos;aucune page n&apos;est publiée, le site public affiche ce contenu par défaut.
        </p>
      )}

      {showPreview && (
        <div className="overflow-hidden rounded-xl border border-gray-200 shadow-sm">
          <SummitPageView title={form.title} content={cleanContent(content)} isPreview={form.status !== "published"} />
        </div>
      )}

      {/* ── Général ── */}
      <SectionCard title="Informations générales" description="Titre, thème, date, lieu, inscription." defaultOpen>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput label="Titre de la page" value={form.title} onChange={(title) => setForm({ ...form, title })} />
          {isNew ? (
            <TextInput
              label="Identifiant (slug)"
              value={form.slug}
              onChange={(slug) => setForm({ ...form, slug: slug.toLowerCase() })}
              hint="Utilisé dans l'URL /summit/<slug>, ex. 2027. Non modifiable ensuite."
              placeholder="2027"
            />
          ) : (
            <div>
              <span className="mb-1 block text-xs font-semibold text-gray-600">Identifiant (slug)</span>
              <p className="flex h-10 items-center rounded-lg border border-gray-100 bg-gray-50 px-3 text-sm text-gray-600">
                /summit/{form.slug}
              </p>
            </div>
          )}
          <label className="flex items-center gap-2 text-sm text-gray-700 sm:col-span-2">
            <input
              type="checkbox"
              checked={form.current}
              onChange={(event) => setForm({ ...form, current: event.target.checked })}
              className="h-4 w-4 accent-[#16A34A]"
            />
            Édition courante (affichée sur /summit)
          </label>
          <TextInput label="Édition" value={content.edition} onChange={(edition) => setContent({ edition })} placeholder="1re édition" />
          <TextInput label="Hashtag" value={content.hashtag} onChange={(hashtag) => setContent({ hashtag })} placeholder="#SAIENSummit2027" />
          <div className="sm:col-span-2">
            <TextInput label="Thème (sans guillemets)" value={content.theme} onChange={(theme) => setContent({ theme })} />
          </div>
          <div className="sm:col-span-2">
            <TextArea label="Sous-titre" rows={2} value={content.subtitle} onChange={(subtitle) => setContent({ subtitle })} />
          </div>
          <TextInput
            label="Début de l'événement"
            type="datetime-local"
            value={isoToLocalInput(content.startsAt)}
            onChange={(value) => setContent({ startsAt: localInputToIso(value) })}
            hint="Sert au compte à rebours et à l'ouverture automatique de l'onglet Avant / Jour J / Après."
          />
          <TextInput label="Date affichée" value={content.dateLabel} onChange={(dateLabel) => setContent({ dateLabel })} />
          <TextInput label="Horaires" value={content.timeLabel} onChange={(timeLabel) => setContent({ timeLabel })} />
          <TextInput label="Lieu" value={content.location} onChange={(location) => setContent({ location })} />
          <TextInput label="Organisateur" value={content.organizer} onChange={(organizer) => setContent({ organizer })} />
          <TextInput label="Participants" value={content.participants} onChange={(participants) => setContent({ participants })} />
          <TextInput
            label="Lien d'inscription / invitation"
            value={content.registrationUrl}
            onChange={(registrationUrl) => setContent({ registrationUrl })}
            hint="Formulaire, Eventbrite... Laisser vide pour masquer le bouton."
          />
          <TextInput
            label="Libellé du bouton"
            value={content.registrationLabel}
            onChange={(registrationLabel) => setContent({ registrationLabel })}
          />
          <div className="sm:col-span-2">
            <UploadInput
              label="Image de fond (affiche, visuel)"
              value={content.heroImageUrl}
              onChange={(heroImageUrl) => setContent({ heroImageUrl })}
              onUpload={uploadImage}
              accept="image/*"
            />
          </div>
          <div className="sm:col-span-2">
            <TextInput
              label="Mention sous le bandeau"
              value={content.statusNote}
              onChange={(statusNote) => setContent({ statusNote })}
              placeholder="Programme provisoire..."
            />
          </div>
        </div>
      </SectionCard>

      {/* ── Présentation ── */}
      <SectionCard title="Présentation & marraine" description="Texte de présentation, objectifs, invitée d'honneur.">
        <div className="space-y-4">
          <TextArea label="Présentation" rows={6} value={content.about} onChange={(about) => setContent({ about })} />
          <div>
            <p className="mb-2 text-xs font-semibold text-gray-600">Objectifs</p>
            <StringListEditor
              items={content.objectives}
              onChange={(objectives) => setContent({ objectives })}
              addLabel="Ajouter un objectif"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput label="Marraine / invité·e d'honneur" value={content.patronName} onChange={(patronName) => setContent({ patronName })} />
            <TextInput label="Fonction" value={content.patronRole} onChange={(patronRole) => setContent({ patronRole })} />
            <div className="sm:col-span-2">
              <UploadInput
                label="Photo"
                value={content.patronPhotoUrl}
                onChange={(patronPhotoUrl) => setContent({ patronPhotoUrl })}
                onUpload={uploadImage}
                accept="image/*"
              />
            </div>
          </div>
        </div>
      </SectionCard>

      {/* ── Programme ── */}
      <SectionCard title="Programme" count={content.programme.length} description="Déroulé de la journée.">
        <ListEditor
          items={content.programme}
          onChange={(programme) => setContent({ programme })}
          createItem={emptySummitProgrammeItem}
          addLabel="Ajouter une séquence"
          itemTitle={(item) => [item.time, item.title].filter(Boolean).join(" · ")}
          renderItem={(item, update) => (
            <div className="grid gap-3 sm:grid-cols-2">
              <TextInput label="Bloc" value={item.block} onChange={(block) => update({ block })} placeholder="Matinée · Présentations" />
              <TextInput label="Horaire" value={item.time} onChange={(time) => update({ time })} placeholder="10h00 – 11h00" />
              <div className="sm:col-span-2">
                <TextInput label="Titre" value={item.title} onChange={(title) => update({ title })} />
              </div>
              <TextArea label="Description" rows={2} value={item.description} onChange={(description) => update({ description })} />
              <TextArea label="Intervenants" rows={2} value={item.speakers} onChange={(speakers) => update({ speakers })} />
            </div>
          )}
        />
      </SectionCard>

      {/* ── Intervenants ── */}
      <SectionCard title="Intervenants" count={content.speakers.length}>
        <ListEditor
          items={content.speakers}
          onChange={(speakers) => setContent({ speakers })}
          createItem={emptySummitSpeaker}
          addLabel="Ajouter un intervenant"
          itemTitle={(item) => item.name}
          renderItem={(item, update) => (
            <div className="grid gap-3 sm:grid-cols-2">
              <TextInput label="Nom complet" value={item.name} onChange={(name) => update({ name })} />
              <TextInput label="Fonction / titre" value={item.role} onChange={(role) => update({ role })} />
              <TextInput label="Organisation" value={item.organization} onChange={(organization) => update({ organization })} />
              <TextInput label="Session" value={item.session} onChange={(session) => update({ session })} />
              <TextInput label="LinkedIn" value={item.linkedin} onChange={(linkedin) => update({ linkedin })} />
              <UploadInput label="Photo" value={item.photoUrl} onChange={(photoUrl) => update({ photoUrl })} onUpload={uploadImage} accept="image/*" />
              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={item.toBeConfirmed}
                  onChange={(event) => update({ toBeConfirmed: event.target.checked })}
                  className="h-4 w-4 accent-[#16A34A]"
                />
                Afficher « À confirmer »
              </label>
            </div>
          )}
        />
      </SectionCard>

      {/* ── Vidéos ── */}
      <SectionCard
        title="Vidéos"
        count={content.videos.length}
        description="Teaser, interviews, live, after movie... YouTube, Google Drive, Vimeo ou fichier mp4."
      >
        <ListEditor
          items={content.videos}
          onChange={(videos) => setContent({ videos })}
          createItem={emptySummitVideo}
          addLabel="Ajouter une vidéo"
          itemTitle={(item) => item.title || item.url}
          renderItem={(item, update) => {
            const embed = getSummitVideoEmbed(item.url);
            return (
              <div className="grid gap-3 sm:grid-cols-2">
                <TextInput label="Titre" value={item.title} onChange={(title) => update({ title })} />
                <SelectInput label="Moment" value={item.phase} onChange={(phase) => update({ phase })} options={PHASE_OPTIONS} />
                <div className="sm:col-span-2">
                  <UploadInput
                    label="Lien de la vidéo"
                    value={item.url}
                    onChange={(url) => update({ url })}
                    onUpload={uploadVideo}
                    accept="video/*"
                    preview="none"
                    placeholder="https://youtu.be/... ou https://drive.google.com/file/d/..."
                    hint={
                      item.url
                        ? embed?.kind === "iframe"
                          ? "Lecteur intégré détecté."
                          : embed?.kind === "file"
                            ? "Fichier vidéo lu directement."
                            : "Lien externe : affiché comme bouton « Voir la vidéo »."
                        : "Pour Google Drive, partagez le fichier en « Tous les utilisateurs disposant du lien ». Téléversement direct limité à 256 Mo."
                    }
                  />
                </div>
                <div className="sm:col-span-2">
                  <TextArea label="Description" rows={2} value={item.description} onChange={(description) => update({ description })} />
                </div>
              </div>
            );
          }}
        />
      </SectionCard>

      {/* ── Activités ── */}
      <SectionCard
        title="Activités avant / pendant / après"
        count={content.activities.length}
        description="Campagne de communication, appels à projets, live, récap, remerciements..."
      >
        <div className="mb-4 flex flex-wrap gap-2">
          {[{ value: "all" as const, label: "Toutes" }, ...PHASE_OPTIONS].map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setActivityFilter(option.value)}
              className={`rounded-full border px-3 py-1 text-xs font-medium ${
                activityFilter === option.value
                  ? "border-[#16A34A] bg-[#16A34A] text-white"
                  : "border-gray-200 text-gray-600 hover:bg-gray-50"
              }`}
            >
              {option.label} (
              {option.value === "all"
                ? content.activities.length
                : content.activities.filter((activity) => activity.phase === option.value).length}
              )
            </button>
          ))}
        </div>
        {activityFilter === "all" ? (
          <ListEditor
            items={content.activities}
            onChange={(activities) => setContent({ activities })}
            createItem={() => emptySummitActivity()}
            addLabel="Ajouter une activité"
            itemTitle={(item) =>
              `${SUMMIT_PHASES.find((phase) => phase.value === item.phase)?.shortLabel ?? ""} · ${item.title}`
            }
            renderItem={(item, update) => <ActivityFields item={item} update={update} />}
          />
        ) : (
          <div className="space-y-3">
            {filteredActivityIndexes.length === 0 && <p className="text-sm text-gray-500">Aucune activité pour cette phase.</p>}
            {filteredActivityIndexes.map(({ activity, index }) => (
              <div key={index} className="rounded-xl border border-gray-200 p-3">
                <div className="mb-3 flex items-center justify-between">
                  <p className="truncate text-sm font-semibold text-[#0A2540]">{activity.title || "Sans titre"}</p>
                  <button
                    type="button"
                    aria-label="Supprimer"
                    onClick={() => setContent({ activities: content.activities.filter((_, i) => i !== index) })}
                    className="rounded-md p-1.5 text-red-500 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <ActivityFields
                  item={activity}
                  update={(patch) =>
                    setContent({
                      activities: content.activities.map((a, i) => (i === index ? { ...a, ...patch } : a)),
                    })
                  }
                />
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                setContent({ activities: [...content.activities, emptySummitActivity(activityFilter as SummitPhase)] })
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-[#16A34A] px-3 py-2 text-sm font-medium text-[#16A34A] hover:bg-green-50"
            >
              <Plus className="h-4 w-4" /> Ajouter une activité
            </button>
            <p className="text-xs text-gray-400">Passez sur « Toutes » pour réordonner les activités.</p>
          </div>
        )}
      </SectionCard>

      {/* ── Galerie & chiffres ── */}
      <SectionCard title="Galerie photos & chiffres clés" count={content.gallery.length + content.keyFigures.length}>
        <div className="space-y-6">
          <div>
            <p className="mb-2 text-sm font-semibold text-[#0A2540]">Chiffres clés</p>
            <ListEditor
              items={content.keyFigures}
              onChange={(keyFigures) => setContent({ keyFigures })}
              createItem={emptySummitKeyFigure}
              addLabel="Ajouter un chiffre"
              itemTitle={(item) => `${item.value} ${item.label}`}
              renderItem={(item, update) => (
                <div className="grid gap-3 sm:grid-cols-2">
                  <TextInput label="Valeur" value={item.value} onChange={(value) => update({ value })} placeholder="50" />
                  <TextInput label="Libellé" value={item.label} onChange={(label) => update({ label })} placeholder="participants" />
                </div>
              )}
            />
          </div>
          <div>
            <p className="mb-2 text-sm font-semibold text-[#0A2540]">Photos</p>
            <ListEditor
              items={content.gallery}
              onChange={(gallery) => setContent({ gallery })}
              createItem={emptySummitGalleryItem}
              addLabel="Ajouter une photo"
              itemTitle={(item) => item.caption}
              renderItem={(item, update) => (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <UploadInput label="Image" value={item.imageUrl} onChange={(imageUrl) => update({ imageUrl })} onUpload={uploadImage} accept="image/*" />
                  </div>
                  <TextInput label="Légende" value={item.caption} onChange={(caption) => update({ caption })} />
                  <SelectInput label="Moment" value={item.phase} onChange={(phase) => update({ phase })} options={PHASE_OPTIONS} />
                </div>
              )}
            />
          </div>
        </div>
      </SectionCard>

      {/* ── Partenaires ── */}
      <SectionCard title="Partenaires" count={content.partners.length}>
        <ListEditor
          items={content.partners}
          onChange={(partners) => setContent({ partners })}
          createItem={emptySummitPartner}
          addLabel="Ajouter un partenaire"
          itemTitle={(item) => item.name}
          renderItem={(item, update) => (
            <div className="grid gap-3 sm:grid-cols-2">
              <TextInput label="Nom" value={item.name} onChange={(name) => update({ name })} />
              <TextInput label="Catégorie" value={item.category} onChange={(category) => update({ category })} placeholder="Institutionnel, Média..." />
              <TextInput label="Site web" value={item.url} onChange={(url) => update({ url })} />
              <UploadInput label="Logo" value={item.logoUrl} onChange={(logoUrl) => update({ logoUrl })} onUpload={uploadImage} accept="image/*" />
            </div>
          )}
        />
      </SectionCard>

      {/* ── Infos pratiques ── */}
      <SectionCard
        title="Infos pratiques, contacts & documents"
        count={content.practicalInfo.length + content.contacts.length + content.documents.length}
      >
        <div className="space-y-6">
          <div>
            <p className="mb-2 text-sm font-semibold text-[#0A2540]">Informations pratiques</p>
            <StringListEditor
              items={content.practicalInfo}
              onChange={(practicalInfo) => setContent({ practicalInfo })}
              addLabel="Ajouter une information"
            />
          </div>
          <div>
            <p className="mb-2 text-sm font-semibold text-[#0A2540]">Contacts</p>
            <ListEditor
              items={content.contacts}
              onChange={(contacts) => setContent({ contacts })}
              createItem={emptySummitContact}
              addLabel="Ajouter un contact"
              itemTitle={(item) => item.name}
              renderItem={(item, update) => (
                <div className="grid gap-3 sm:grid-cols-3">
                  <TextInput label="Nom" value={item.name} onChange={(name) => update({ name })} />
                  <TextInput label="Rôle" value={item.role} onChange={(role) => update({ role })} />
                  <TextInput label="Email" type="email" value={item.email} onChange={(email) => update({ email })} />
                </div>
              )}
            />
          </div>
          <div>
            <p className="mb-2 text-sm font-semibold text-[#0A2540]">Documents à télécharger</p>
            <ListEditor
              items={content.documents}
              onChange={(documents) => setContent({ documents })}
              createItem={emptySummitDocument}
              addLabel="Ajouter un document"
              itemTitle={(item) => item.title}
              renderItem={(item, update) => (
                <div className="grid gap-3 sm:grid-cols-2">
                  <TextInput label="Titre" value={item.title} onChange={(title) => update({ title })} placeholder="Programme (PDF)" />
                  <TextInput label="Lien" value={item.url} onChange={(url) => update({ url })} />
                </div>
              )}
            />
          </div>
        </div>
      </SectionCard>

      {/* ── Zone sensible ── */}
      <div className="flex flex-wrap gap-3 pb-8">
        <button
          type="button"
          onClick={onResetContent}
          className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-700 hover:bg-gray-50"
        >
          <RotateCcw className="h-4 w-4" /> Recharger le contenu par défaut
        </button>
        {!isNew && (
          <button
            type="button"
            onClick={() => void onDelete()}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 text-sm text-red-600 hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4" /> Supprimer cette édition
          </button>
        )}
      </div>
    </div>
  );
}

function ActivityFields({
  item,
  update,
}: {
  item: SummitContent["activities"][number];
  update: (patch: Partial<SummitContent["activities"][number]>) => void;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <TextInput label="Titre" value={item.title} onChange={(title) => update({ title })} />
      </div>
      <SelectInput label="Moment" value={item.phase} onChange={(phase) => update({ phase })} options={PHASE_OPTIONS} />
      <SelectInput label="Statut" value={item.status} onChange={(status) => update({ status })} options={SUMMIT_ACTIVITY_STATUSES} />
      <TextInput label="Date / période" value={item.dateLabel} onChange={(dateLabel) => update({ dateLabel })} placeholder="Décembre 2026" />
      <UploadInput label="Image" value={item.imageUrl} onChange={(imageUrl) => update({ imageUrl })} onUpload={uploadImage} accept="image/*" />
      <div className="sm:col-span-2">
        <TextArea label="Description" rows={2} value={item.description} onChange={(description) => update({ description })} />
      </div>
      <TextInput label="Lien (post, formulaire, article...)" value={item.link} onChange={(link) => update({ link })} />
      <TextInput label="Libellé du lien" value={item.linkLabel} onChange={(linkLabel) => update({ linkLabel })} placeholder="En savoir plus" />
    </div>
  );
}
