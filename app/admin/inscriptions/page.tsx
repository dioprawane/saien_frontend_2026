"use client";

import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Filter,
  MapPin,
  MoreHorizontal,
  Phone,
  Search,
  ShieldX,
  Trash2,
  Undo2,
  UserCheck,
  Users,
} from "lucide-react";
import {
  type AdminRegistration,
  type AdminMemberType,
  type AdminRegistrationStatus,
  bulkUpdateAdminRegistrationStatus,
  deleteAdminRegistration,
  getAdminRegistrations,
  updateAdminRegistrationStatus,
} from "@/lib/api/admin";
import { getApiErrorMessage } from "@/lib/api/errors";

const DEFAULT_ITEMS_PER_PAGE = 8;
const PAGE_SIZE_OPTIONS = [8, 12, 20] as const;

type RegistrationStatus = AdminRegistrationStatus;
type MemberType = AdminMemberType;

const statusLabel: Record<RegistrationStatus, string> = {
  pending: "En attente",
  approved: "Validee",
  rejected: "Refusee",
};

const statusClassName: Record<RegistrationStatus, string> = {
  pending: "bg-orange-100 text-orange-700",
  approved: "bg-green-100 text-green-700",
  rejected: "bg-red-100 text-red-700",
};

const typeLabel: Record<MemberType, string> = {
  active: "Actif",
  adherent: "Adherent",
  honor: "Honneur",
  benefactor: "Bienfaiteur",
};

const formatDate = (isoDate: string) =>
  new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(isoDate));

const sourceLabel: Record<string, string> = {
  website: "Site web",
  event: "Événement",
  referral: "Recommandation / Parrainage",
};

const paymentMethodLabel: Record<string, string> = {
  helloasso: "HelloAsso (carte bancaire)",
  bank_transfer: "Virement bancaire",
  mobile_money: "Wave",
};

const formatLocation = (registration: AdminRegistration) =>
  [registration.city, registration.country].filter(Boolean).join(", ") || "Non renseigné";

function RegistrationDetails({ registration }: { registration: AdminRegistration }) {
  const payment = registration.paymentMethod
    ? [
        paymentMethodLabel[registration.paymentMethod] ?? registration.paymentMethod,
        registration.paymentReference && `Réf. ${registration.paymentReference}`,
        registration.paymentDate && `le ${registration.paymentDate}`,
      ]
        .filter(Boolean)
        .join(" · ")
    : "Aucun (sans carte privilèges)";

  const fields: Array<{ label: string; value: React.ReactNode; wide?: boolean }> = [
    {
      label: "Téléphone",
      value: registration.phone ? (
        <a href={`tel:${registration.phone.replace(/\s+/g, "")}`} className="text-[#16A34A] hover:underline">
          {registration.phone}
        </a>
      ) : (
        "Non renseigné"
      ),
    },
    { label: "Email", value: registration.email },
    { label: "Ville", value: registration.city || "Non renseignée" },
    { label: "Pays", value: registration.country || "Non renseigné" },
    { label: "Fonction", value: registration.title || "Non renseignée" },
    { label: "Domaine principal", value: registration.expertise || "Non renseigné" },
    { label: "Source", value: sourceLabel[registration.source] ?? registration.source },
    {
      label: "Compte",
      value: registration.accountMode === "existing" ? "Compte existant" : "Création automatique",
    },
    { label: "RGPD image", value: registration.imageConsent ? "Oui" : "Non" },
    { label: "Paiement", value: payment },
    {
      label: "Parcours professionnel",
      value: registration.professionalBackground || "Non renseigné",
      wide: true,
    },
  ];

  if (registration.note || registration.reviewer) {
    fields.push({
      label: "Décision",
      value: [registration.reviewer, registration.reviewedAt && formatDate(registration.reviewedAt), registration.note]
        .filter(Boolean)
        .join(" · "),
      wide: true,
    });
  }

  return (
    <dl className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2 lg:grid-cols-4">
      {fields.map((field) => (
        <div
          key={field.label}
          className={`rounded-lg bg-gray-50 p-2 ${field.wide ? "sm:col-span-2 lg:col-span-4" : ""}`}
        >
          <dt className="text-[11px] uppercase tracking-wide text-gray-400">{field.label}</dt>
          <dd className="mt-1 whitespace-pre-line break-words font-medium text-gray-700">{field.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function InscriptionsAdminPage() {
  const [registrations, setRegistrations] = useState<AdminRegistration[]>([]);
  const [isLoadingRegistrations, setIsLoadingRegistrations] = useState(true);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [isMutating, setIsMutating] = useState(false);

  const [searchValue, setSearchValue] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | RegistrationStatus>("all");
  const [typeFilter, setTypeFilter] = useState<"all" | MemberType>("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState<number>(DEFAULT_ITEMS_PER_PAGE);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const loadRegistrations = useCallback(async () => {
    setIsLoadingRegistrations(true);
    setRequestError(null);

    try {
      const response = await getAdminRegistrations();
      setRegistrations(response);
    } catch (error) {
      setRequestError(getApiErrorMessage(error, "Impossible de charger les demandes d'adhésion depuis la base de données."));
    } finally {
      setIsLoadingRegistrations(false);
    }
  }, []);

  useEffect(() => {
    void loadRegistrations();
  }, [loadRegistrations]);

  const filteredRegistrations = useMemo(() => {
    const normalizedSearch = searchValue.trim().toLowerCase();

    return [...registrations]
      .filter((registration) => {
        if (statusFilter !== "all" && registration.status !== statusFilter) return false;
        if (typeFilter !== "all" && registration.type !== typeFilter) return false;

        if (!normalizedSearch) return true;

        return (
          registration.fullName.toLowerCase().includes(normalizedSearch) ||
          registration.email.toLowerCase().includes(normalizedSearch) ||
          registration.id.toLowerCase().includes(normalizedSearch) ||
          (registration.phone ?? "").toLowerCase().includes(normalizedSearch) ||
          (registration.city ?? "").toLowerCase().includes(normalizedSearch) ||
          (registration.country ?? "").toLowerCase().includes(normalizedSearch)
        );
      })
      .sort(
        (left, right) =>
          new Date(right.submittedAt).getTime() - new Date(left.submittedAt).getTime(),
      );
  }, [registrations, searchValue, statusFilter, typeFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredRegistrations.length / itemsPerPage));

  useEffect(() => {
    setPage((previous) => Math.min(previous, totalPages));
  }, [totalPages]);

  useEffect(() => {
    setSelectedIds((previous) =>
      previous.filter((id) => filteredRegistrations.some((registration) => registration.id === id)),
    );
  }, [filteredRegistrations]);

  const safePage = Math.min(page, totalPages);
  const firstIndex = (safePage - 1) * itemsPerPage;
  const pageRows = filteredRegistrations.slice(firstIndex, firstIndex + itemsPerPage);

  const allRowsSelected = pageRows.length > 0 && pageRows.every((row) => selectedIds.includes(row.id));

  const setAllRowsSelected = (selected: boolean) => {
    if (!selected) {
      setSelectedIds((previous) => previous.filter((id) => !pageRows.some((row) => row.id === id)));
      return;
    }

    setSelectedIds((previous) => {
      const next = new Set(previous);
      pageRows.forEach((row) => next.add(row.id));
      return [...next];
    });
  };

  const toggleRow = (registrationId: string) => {
    setSelectedIds((previous) =>
      previous.includes(registrationId)
        ? previous.filter((id) => id !== registrationId)
        : [...previous, registrationId],
    );
  };

  const resetSelection = () => setSelectedIds([]);

  const replaceRegistration = (updated: AdminRegistration) => {
    setRegistrations((previous) =>
      previous.map((registration) =>
        registration.id === updated.id ? updated : registration,
      ),
    );
  };

  const updateStatus = async (registrationId: string, status: RegistrationStatus, note?: string) => {
    setIsMutating(true);
    setRequestError(null);

    try {
      const updated = await updateAdminRegistrationStatus(registrationId, {
        status,
        reviewer: "Admin",
        note,
      });
      replaceRegistration(updated);
    } catch (error) {
      setRequestError(getApiErrorMessage(error, "Impossible de mettre à jour le statut de la demande d'adhésion."));
    } finally {
      setIsMutating(false);
    }
  };

  const removeRegistration = async (registrationId: string) => {
    setIsMutating(true);
    setRequestError(null);

    try {
      await deleteAdminRegistration(registrationId);
      setRegistrations((previous) => previous.filter((registration) => registration.id !== registrationId));
      setSelectedIds((previous) => previous.filter((id) => id !== registrationId));
    } catch (error) {
      setRequestError(getApiErrorMessage(error, "Impossible de supprimer la demande d'adhésion."));
    } finally {
      setIsMutating(false);
    }
  };

  const runBulkAction = async (status: RegistrationStatus) => {
    if (selectedIds.length === 0) return;

    setIsMutating(true);
    setRequestError(null);

    try {
      const updated = await bulkUpdateAdminRegistrationStatus({
        registrationIds: selectedIds,
        status,
        reviewer: "Admin",
        note: status === "rejected" ? "Refus administratif" : undefined,
      });

      const byId = new Map(updated.map((registration) => [registration.id, registration]));
      setRegistrations((previous) =>
        previous.map((registration) => byId.get(registration.id) ?? registration),
      );
      resetSelection();
    } catch (error) {
      setRequestError(getApiErrorMessage(error, "Impossible d'appliquer l'action en masse."));
    } finally {
      setIsMutating(false);
    }
  };

  const summary = useMemo(() => {
    const pendingRegistrations = registrations.filter((item) => item.status === "pending").length;
    const approvedRegistrations = registrations.filter((item) => item.status === "approved").length;
    const rejectedRegistrations = registrations.filter((item) => item.status === "rejected").length;

    return {
      pendingRegistrations,
      approvedRegistrations,
      rejectedRegistrations,
    };
  }, [registrations]);

  const stats = [
    {
      label: "Demandes",
      value: registrations.length,
      icon: Users,
      color: "text-blue-700",
      bg: "bg-blue-100",
    },
    {
      label: "En attente",
      value: summary.pendingRegistrations,
      icon: Clock3,
      color: "text-orange-700",
      bg: "bg-orange-100",
    },
    {
      label: "Validees",
      value: summary.approvedRegistrations,
      icon: CheckCircle2,
      color: "text-green-700",
      bg: "bg-green-100",
    },
    {
      label: "Refusees",
      value: summary.rejectedRegistrations,
      icon: ShieldX,
      color: "text-red-700",
      bg: "bg-red-100",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <div key={stat.label} className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex items-center gap-4">
            <div className={`w-12 h-12 rounded-full ${stat.bg} ${stat.color} flex items-center justify-center`}>
              <stat.icon size={22} />
            </div>
            <div>
              <p className="text-sm text-gray-500 font-medium">{stat.label}</p>
              <h3 className="text-2xl font-bold text-gray-900">{stat.value}</h3>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-100 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <h2 className="text-lg font-bold text-[#0A2540]">Demandes d&apos;adhésion</h2>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                <input
                  type="text"
                  value={searchValue}
                  onChange={(event) => {
                    setSearchValue(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Rechercher nom, email, tél., pays"
                  className="h-10 w-full sm:w-64 rounded-lg border border-gray-200 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]/40"
                />
              </div>

              <div className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3">
                <Filter size={15} className="text-gray-400" />
                <select
                  value={statusFilter}
                  onChange={(event) => {
                    setStatusFilter(event.target.value as "all" | RegistrationStatus);
                    setPage(1);
                  }}
                  className="h-10 bg-transparent text-sm text-gray-700 focus:outline-none"
                >
                  <option value="all">Tous statuts</option>
                  <option value="pending">En attente</option>
                  <option value="approved">Validees</option>
                  <option value="rejected">Refusees</option>
                </select>
              </div>

              <div className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3">
                <select
                  value={typeFilter}
                  onChange={(event) => {
                    setTypeFilter(event.target.value as "all" | MemberType);
                    setPage(1);
                  }}
                  className="h-10 bg-transparent text-sm text-gray-700 focus:outline-none"
                >
                  <option value="all">Tous types</option>
                  <option value="active">Actif</option>
                  <option value="adherent">Adherent</option>
                  <option value="honor">Honneur</option>
                  <option value="benefactor">Bienfaiteur</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <button
              type="button"
              onClick={() => {
                void runBulkAction("approved");
              }}
              disabled={selectedIds.length === 0 || isMutating}
              className="inline-flex items-center gap-1 rounded-lg bg-green-600 px-3 py-2 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-50"
            >
              <CheckCircle2 size={14} />
              Valider selection
            </button>
            <button
              type="button"
              onClick={() => {
                void runBulkAction("rejected");
              }}
              disabled={selectedIds.length === 0 || isMutating}
              className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
            >
              <ShieldX size={14} />
              Refuser selection
            </button>
            <button
              type="button"
              onClick={() => {
                void runBulkAction("pending");
              }}
              disabled={selectedIds.length === 0 || isMutating}
              className="inline-flex items-center gap-1 rounded-lg bg-gray-100 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-200 disabled:opacity-50"
            >
              <Undo2 size={14} />
              Repasser en attente
            </button>
            {selectedIds.length > 0 && (
              <p className="text-xs text-gray-500">{selectedIds.length} element(s) selectionne(s)</p>
            )}

            <div className="inline-flex items-center gap-2 sm:ml-auto">
              <label htmlFor="inscriptions-page-size" className="text-xs text-gray-500">
                Lignes
              </label>
              <select
                id="inscriptions-page-size"
                value={itemsPerPage}
                onChange={(event) => {
                  setItemsPerPage(Number(event.target.value));
                  setPage(1);
                  resetSelection();
                }}
                className="h-8 rounded-md border border-gray-200 px-2 text-xs text-gray-700"
              >
                {PAGE_SIZE_OPTIONS.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {requestError && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {requestError}
            </p>
          )}
        </div>

        <div className="space-y-3 p-4 md:hidden">
          {isLoadingRegistrations && (
            <p className="rounded-lg border border-slate-200 px-4 py-8 text-center text-sm text-slate-500">
              Chargement des demandes d&apos;adhésion depuis la base de données...
            </p>
          )}

          {pageRows.map((registration) => (
            <MobileRegistrationCard
              key={registration.id}
              registration={registration}
              isSelected={selectedIds.includes(registration.id)}
              onToggleSelect={() => toggleRow(registration.id)}
              onApprove={() => {
                void updateStatus(registration.id, "approved");
              }}
              onReject={() => {
                void updateStatus(registration.id, "rejected", "Refus administratif");
              }}
              onSetPending={() => {
                void updateStatus(registration.id, "pending");
              }}
              onDelete={() => {
                void removeRegistration(registration.id);
              }}
            />
          ))}

          {!isLoadingRegistrations && pageRows.length === 0 && (
            <p className="rounded-lg border border-dashed border-gray-200 px-4 py-8 text-center text-sm text-gray-500">
              Aucune demande d&apos;adhésion ne correspond aux filtres.
            </p>
          )}
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-xs font-semibold uppercase tracking-wider">
                <th className="px-4 py-3 border-b border-gray-100">
                  <input
                    type="checkbox"
                    checked={allRowsSelected}
                    onChange={(event) => setAllRowsSelected(event.target.checked)}
                    aria-label="Selectionner la page"
                  />
                </th>
                <th className="px-4 py-3 border-b border-gray-100">Nom</th>
                <th className="px-4 py-3 border-b border-gray-100">Email</th>
                <th className="px-4 py-3 border-b border-gray-100">Type</th>
                <th className="px-4 py-3 border-b border-gray-100">Fonction</th>
                <th className="px-4 py-3 border-b border-gray-100">RGPD image</th>
                <th className="px-4 py-3 border-b border-gray-100">Date</th>
                <th className="px-4 py-3 border-b border-gray-100">Statut</th>
                <th className="px-4 py-3 border-b border-gray-100 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoadingRegistrations && (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-sm text-gray-500">
                    Chargement des demandes d&apos;adhésion depuis la base de données...
                  </td>
                </tr>
              )}

              {pageRows.map((registration) => (
                <Fragment key={registration.id}>
                <tr className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-4">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(registration.id)}
                      onChange={() => toggleRow(registration.id)}
                      aria-label={`Selectionner ${registration.fullName}`}
                    />
                  </td>
                  <td className="px-4 py-4">
                    <p className="font-semibold text-gray-900">{registration.fullName}</p>
                    <p className="text-xs text-gray-400">{registration.id}</p>
                    <p className="text-xs text-gray-400 mt-1">
                      {registration.phone || "Téléphone non renseigné"} · {formatLocation(registration)}
                    </p>
                    <button
                      type="button"
                      onClick={() => setExpandedId((current) => (current === registration.id ? null : registration.id))}
                      aria-expanded={expandedId === registration.id}
                      className="mt-1 text-xs font-semibold text-[#16A34A] hover:underline"
                    >
                      {expandedId === registration.id ? "Masquer le dossier" : "Voir le dossier"}
                    </button>
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-600">{registration.email}</td>
                  <td className="px-4 py-4">
                    <span className="inline-flex rounded-full bg-sky-100 px-2.5 py-1 text-xs font-semibold text-sky-700">
                      {typeLabel[registration.type]}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-600">{registration.title || "\u2014"}</td>
                  <td className="px-4 py-4 text-sm text-gray-600">{registration.imageConsent ? "Oui" : "Non"}</td>
                  <td className="px-4 py-4 text-sm text-gray-500">{formatDate(registration.submittedAt)}</td>
                  <td className="px-4 py-4">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${statusClassName[registration.status]}`}
                    >
                      {statusLabel[registration.status]}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-right">
                    <RegistrationRowActions
                      registration={registration}
                      onApprove={() => {
                        void updateStatus(registration.id, "approved");
                      }}
                      onReject={() => {
                        void updateStatus(registration.id, "rejected", "Refus administratif");
                      }}
                      onSetPending={() => {
                        void updateStatus(registration.id, "pending");
                      }}
                      onDelete={() => {
                        void removeRegistration(registration.id);
                      }}
                    />
                  </td>
                </tr>
                {expandedId === registration.id && (
                  <tr className="bg-white">
                    <td colSpan={9} className="px-4 pb-4">
                      <RegistrationDetails registration={registration} />
                    </td>
                  </tr>
                )}
                </Fragment>
              ))}

              {!isLoadingRegistrations && pageRows.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-sm text-gray-500">
                    Aucune demande d&apos;adhésion ne correspond aux filtres.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="p-4 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-sm text-gray-500">
          <p>
            Affichage {filteredRegistrations.length === 0 ? 0 : firstIndex + 1} a{" "}
            {Math.min(firstIndex + itemsPerPage, filteredRegistrations.length)} sur {filteredRegistrations.length}
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setPage((previous) => Math.max(1, previous - 1));
                resetSelection();
              }}
              disabled={safePage <= 1}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 text-gray-600 disabled:opacity-50"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="text-xs font-semibold text-gray-700">
              Page {safePage} / {totalPages}
            </span>
            <button
              type="button"
              onClick={() => {
                setPage((previous) => Math.min(totalPages, previous + 1));
                resetSelection();
              }}
              disabled={safePage >= totalPages}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 text-gray-600 disabled:opacity-50"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function MobileRegistrationCard({
  registration,
  isSelected,
  onToggleSelect,
  onApprove,
  onReject,
  onSetPending,
  onDelete,
}: {
  registration: AdminRegistration;
  isSelected: boolean;
  onToggleSelect: () => void;
  onApprove: () => void;
  onReject: () => void;
  onSetPending: () => void;
  onDelete: () => void;
}) {
  return (
    <article className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex items-start gap-3">
        <input
          type="checkbox"
          checked={isSelected}
          onChange={onToggleSelect}
          aria-label={`Selectionner ${registration.fullName}`}
          className="mt-1"
        />

        <div className="min-w-0 flex-1">
          <p className="font-semibold text-gray-900">{registration.fullName}</p>
          <p className="truncate text-sm text-gray-600">{registration.email}</p>
          {registration.phone ? (
            <a
              href={`tel:${registration.phone.replace(/\s+/g, "")}`}
              className="mt-1 inline-flex items-center gap-1 text-sm font-medium text-[#16A34A]"
            >
              <Phone size={13} aria-hidden="true" />
              {registration.phone}
            </a>
          ) : (
            <p className="mt-1 inline-flex items-center gap-1 text-sm text-gray-400">
              <Phone size={13} aria-hidden="true" />
              Téléphone non renseigné
            </p>
          )}
          <p className="mt-0.5 flex items-center gap-1 text-xs text-gray-500">
            <MapPin size={12} aria-hidden="true" />
            {formatLocation(registration)}
          </p>
          <p className="mt-1 text-xs text-gray-400">{registration.id}</p>
        </div>

        <RegistrationRowActions
          registration={registration}
          onApprove={onApprove}
          onReject={onReject}
          onSetPending={onSetPending}
          onDelete={onDelete}
        />
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-lg bg-gray-50 p-2">
          <p className="text-[11px] uppercase tracking-wide text-gray-400">Statut</p>
          <span
            className={`mt-1 inline-flex items-center rounded-full px-2 py-0.5 font-semibold ${statusClassName[registration.status]}`}
          >
            {statusLabel[registration.status]}
          </span>
        </div>

        <div className="rounded-lg bg-gray-50 p-2">
          <p className="text-[11px] uppercase tracking-wide text-gray-400">Type</p>
          <p className="mt-1 font-medium text-gray-700">{typeLabel[registration.type]}</p>
        </div>

        <div className="rounded-lg bg-gray-50 p-2">
          <p className="text-[11px] uppercase tracking-wide text-gray-400">Fonction</p>
          <p className="mt-1 font-medium text-gray-700">{registration.title || "—"}</p>
        </div>

        <div className="rounded-lg bg-gray-50 p-2">
          <p className="text-[11px] uppercase tracking-wide text-gray-400">RGPD image</p>
          <p className="mt-1 font-medium text-gray-700">{registration.imageConsent ? "Oui" : "Non"}</p>
        </div>

        <div className="rounded-lg bg-gray-50 p-2">
          <p className="text-[11px] uppercase tracking-wide text-gray-400">Date</p>
          <p className="mt-1 font-medium text-gray-700">{formatDate(registration.submittedAt)}</p>
        </div>
      </div>

      <details className="mt-3 group">
        <summary className="cursor-pointer list-none text-xs font-semibold text-[#16A34A] [&::-webkit-details-marker]:hidden">
          <span className="group-open:hidden">Voir le dossier complet</span>
          <span className="hidden group-open:inline">Masquer le dossier</span>
        </summary>
        <div className="mt-2">
          <RegistrationDetails registration={registration} />
        </div>
      </details>
    </article>
  );
}

function RegistrationRowActions({
  registration,
  onApprove,
  onReject,
  onSetPending,
  onDelete,
}: {
  registration: AdminRegistration;
  onApprove: () => void;
  onReject: () => void;
  onSetPending: () => void;
  onDelete: () => void;
}) {
  const closeMenu = (target: EventTarget | null) => {
    if (!(target instanceof HTMLElement)) return;
    target.closest("details")?.removeAttribute("open");
  };

  return (
    <details className="relative inline-block text-left">
      <summary className="list-none inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-gray-200 text-gray-600 hover:bg-gray-100 [&::-webkit-details-marker]:hidden">
        <MoreHorizontal size={16} />
      </summary>

      <div className="absolute right-0 z-20 mt-2 w-44 rounded-lg border border-gray-200 bg-white p-1 shadow-lg">
        {registration.status !== "approved" && (
          <button
            type="button"
            onClick={(event) => {
              onApprove();
              closeMenu(event.currentTarget);
            }}
            className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-xs font-semibold text-green-700 hover:bg-green-50"
          >
            <UserCheck size={13} />
            Valider
          </button>
        )}

        {registration.status !== "rejected" && (
          <button
            type="button"
            onClick={(event) => {
              onReject();
              closeMenu(event.currentTarget);
            }}
            className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
          >
            <ShieldX size={13} />
            Refuser
          </button>
        )}

        {registration.status !== "pending" && (
          <button
            type="button"
            onClick={(event) => {
              onSetPending();
              closeMenu(event.currentTarget);
            }}
            className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-100"
          >
            <Undo2 size={13} />
            Remettre en attente
          </button>
        )}

        <button
          type="button"
          onClick={(event) => {
            onDelete();
            closeMenu(event.currentTarget);
          }}
          className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-100"
        >
          <Trash2 size={13} />
          Supprimer
        </button>
      </div>
    </details>
  );
}
