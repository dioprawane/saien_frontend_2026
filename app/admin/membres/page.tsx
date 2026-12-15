"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Award,
  Check,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";
import {
  type AdminMember,
  type AdminMemberNetworkProfilePayload,
  type AdminMemberProfilePayload,
  type AdminNetworkSection,
  type AdminRole,
  type AdminMemberStatus as MemberStatus,
  type AdminMemberType as MemberType,
  createAdminMember,
  deleteAdminMember,
  getAdminMembers,
  updateAdminMemberNetworkProfile,
  updateAdminMemberProfile,
  updateAdminMemberRole,
  updateAdminMemberStatus,
  updateAdminMemberType,
} from "@/lib/api/admin";
import { getApiErrorMessage } from "@/lib/api/errors";
import { useUserSession } from "@/components/auth/UserSessionContext";
import CountryCityFields from "@/components/forms/CountryCityFields";

const typeLabel: Record<MemberType, string> = {
  active: "Actif",
  adherent: "Adherent",
  honor: "Honneur",
  benefactor: "Bienfaiteur",
};

const roleLabel: Record<AdminRole, string> = {
  member: "Membre",
  admin: "Admin",
  "super-admin": "Super Admin",
  "admin-event": "Admin Evenements",
};

const statusLabel: Record<MemberStatus, string> = {
  active: "Actif",
  pending: "En cours",
  expired: "Expire",
  suspended: "Suspendu",
};

const networkSectionLabel: Record<AdminNetworkSection, string> = {
  BUREAU: "Bureau",
  HONOR: "Membres d'honneur",
  MEMBER: "Membres",
};

const STATUS_ACTIONS: Array<{ value: MemberStatus; label: string }> = [
  { value: "active", label: "Activer" },
  { value: "pending", label: "En cours" },
  { value: "expired", label: "Expire" },
  { value: "suspended", label: "Suspendre" },
];

const getStatusBadgeClass = (status: MemberStatus) => {
  if (status === "active") return "bg-emerald-100 text-emerald-700";
  if (status === "pending") return "bg-amber-100 text-amber-700";
  if (status === "expired") return "bg-slate-100 text-slate-700";
  return "bg-rose-100 text-rose-700";
};

const formatMemberLocation = (member: AdminMember) =>
  [member.city, member.country].filter(Boolean).join(", ") || "—";

const formatDate = (isoDate: string) =>
  new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(isoDate));

const DEFAULT_ITEMS_PER_PAGE = 8;
const PAGE_SIZE_OPTIONS = [8, 12, 20] as const;

export default function MembresAdminPage() {
  const supportsExtendedStatuses = true;

  const [members, setMembers] = useState<AdminMember[]>([]);
  const [isLoadingMembers, setIsLoadingMembers] = useState(true);
  const [isMutating, setIsMutating] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);

  const [searchValue, setSearchValue] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | MemberType>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | MemberStatus>("all");
  const [roleFilter, setRoleFilter] = useState<"all" | AdminRole>("all");
  const [page, setPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState<number>(DEFAULT_ITEMS_PER_PAGE);
  const [networkEditMember, setNetworkEditMember] = useState<AdminMember | null>(null);
  const { session } = useUserSession();
  const isSuperAdmin = session?.role === "super-admin";
  const [newMember, setNewMember] = useState({
    fullName: "",
    email: "",
    type: "active" as MemberType,
    city: "",
    role: "member" as AdminRole,
  });

  const loadMembers = useCallback(async () => {
    setIsLoadingMembers(true);
    setRequestError(null);

    try {
      const response = await getAdminMembers();
      setMembers(response);
    } catch (error) {
      setRequestError(getApiErrorMessage(error, "Impossible de charger les membres depuis la base de données."));
    } finally {
      setIsLoadingMembers(false);
    }
  }, []);

  useEffect(() => {
    void loadMembers();
  }, [loadMembers]);

  const filteredMembers = useMemo(() => {
    const normalizedSearch = searchValue.trim().toLowerCase();

    return [...members]
      .filter((member) => {
        if (typeFilter !== "all" && member.type !== typeFilter) return false;
        if (statusFilter !== "all" && member.status !== statusFilter) return false;
        if (roleFilter !== "all" && member.role !== roleFilter) return false;

        if (!normalizedSearch) return true;

        return (
          member.fullName.toLowerCase().includes(normalizedSearch) ||
          member.email.toLowerCase().includes(normalizedSearch) ||
          (member.city ?? "").toLowerCase().includes(normalizedSearch) ||
          (member.country ?? "").toLowerCase().includes(normalizedSearch) ||
          (member.phone ?? "").toLowerCase().includes(normalizedSearch)
        );
      })
      .sort((left, right) => left.fullName.localeCompare(right.fullName));
  }, [members, roleFilter, searchValue, statusFilter, typeFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredMembers.length / itemsPerPage));

  useEffect(() => {
    setPage((previous) => Math.min(previous, totalPages));
  }, [totalPages]);

  const safePage = Math.min(page, totalPages);
  const firstIndex = (safePage - 1) * itemsPerPage;
  const pageRows = filteredMembers.slice(firstIndex, firstIndex + itemsPerPage);

  const stats = {
    total: members.length,
    active: members.filter((member) => member.status === "active").length,
    suspended: members.filter((member) => member.status === "suspended").length,
    admins: members.filter((member) => member.role !== "member").length,
  };

  const replaceMember = (updated: AdminMember) => {
    setMembers((previous) =>
      previous.map((member) =>
        member.id === updated.id ? updated : member,
      ),
    );
  };

  const handleCreateMember = async () => {
    if (!newMember.fullName.trim() || !newMember.email.trim()) return;

    setIsMutating(true);
    setRequestError(null);

    try {
      const created = await createAdminMember({
        fullName: newMember.fullName.trim(),
        email: newMember.email.trim(),
        type: newMember.type,
        city: newMember.city.trim(),
        role: newMember.role,
        title: "",
        phone: "",
        country: "",
        expertise: "",
      });

      setMembers((previous) => [created, ...previous]);

      setNewMember({
        fullName: "",
        email: "",
        type: "active",
        city: "",
        role: "member",
      });
    } catch (error) {
      setRequestError(getApiErrorMessage(error, "Impossible d'ajouter le membre."));
    } finally {
      setIsMutating(false);
    }
  };

  const handleSetMemberStatus = async (memberId: string, status: MemberStatus) => {
    if (!supportsExtendedStatuses && (status === "pending" || status === "expired")) {
      setRequestError(
        "Les statuts En cours et Expire ne sont pas encore actives. Activez NEXT_PUBLIC_MEMBER_STATUS_EXTENDED=true apres la mise a jour backend + BDD.",
      );
      return;
    }

    setIsMutating(true);
    setRequestError(null);

    try {
      const updated = await updateAdminMemberStatus(memberId, status);
      replaceMember(updated);
    } catch (error) {
      setRequestError(getApiErrorMessage(error, "Impossible de mettre à jour le statut du membre."));
    } finally {
      setIsMutating(false);
    }
  };

  const handleChangeMemberType = async (memberId: string, type: MemberType) => {
    setIsMutating(true);
    setRequestError(null);

    try {
      const updated = await updateAdminMemberType(memberId, type);
      replaceMember(updated);
    } catch (error) {
      setRequestError(getApiErrorMessage(error, "Impossible de mettre à jour le type du membre."));
    } finally {
      setIsMutating(false);
    }
  };

  const handleChangeMemberRole = async (memberId: string, role: AdminRole) => {
    setIsMutating(true);
    setRequestError(null);

    try {
      const updated = await updateAdminMemberRole(memberId, role);
      replaceMember(updated);
    } catch (error) {
      setRequestError(getApiErrorMessage(error, "Impossible de mettre à jour le rôle du membre."));
    } finally {
      setIsMutating(false);
    }
  };

  const handleSaveNetworkProfile = async (
    memberId: string,
    payload: AdminMemberNetworkProfilePayload | AdminMemberProfilePayload,
  ): Promise<string | null> => {
    setIsMutating(true);

    try {
      const updated =
        "fullName" in payload
          ? await updateAdminMemberProfile(memberId, payload)
          : await updateAdminMemberNetworkProfile(memberId, payload);
      replaceMember(updated);
      setNetworkEditMember(null);
      return null;
    } catch (error) {
      return getApiErrorMessage(error, "Impossible de mettre à jour le profil du membre.");
    } finally {
      setIsMutating(false);
    }
  };

  const handleDeleteMember = async (memberId: string) => {
    setIsMutating(true);
    setRequestError(null);

    try {
      await deleteAdminMember(memberId);
      setMembers((previous) => previous.filter((member) => member.id !== memberId));
    } catch (error) {
      setRequestError(getApiErrorMessage(error, "Impossible de supprimer ce membre."));
    } finally {
      setIsMutating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <article className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm">
          <p className="text-sm text-gray-500">Membres total</p>
          <p className="mt-1 text-3xl font-bold text-gray-900">{stats.total}</p>
        </article>
        <article className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm">
          <p className="text-sm text-gray-500">Membres actifs</p>
          <p className="mt-1 text-3xl font-bold text-green-700">{stats.active}</p>
        </article>
        <article className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm">
          <p className="text-sm text-gray-500">Comptes suspendus</p>
          <p className="mt-1 text-3xl font-bold text-orange-700">{stats.suspended}</p>
        </article>
        <article className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm">
          <p className="text-sm text-gray-500">Roles admin</p>
          <p className="mt-1 text-3xl font-bold text-blue-700">{stats.admins}</p>
        </article>
      </div>

      <section className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 space-y-4">
        <h2 className="text-lg font-bold text-[#0A2540] inline-flex items-center gap-2">
          <Plus size={18} className="text-[#16A34A]" />
          Ajouter un membre
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-6 gap-3">
          <input
            type="text"
            value={newMember.fullName}
            onChange={(event) => setNewMember((previous) => ({ ...previous, fullName: event.target.value }))}
            placeholder="Nom complet"
            className="h-10 rounded-lg border border-gray-200 px-3 text-sm min-w-0"
          />
          <input
            type="email"
            value={newMember.email}
            onChange={(event) => setNewMember((previous) => ({ ...previous, email: event.target.value }))}
            placeholder="Email"
            className="h-10 rounded-lg border border-gray-200 px-3 text-sm min-w-0"
          />
          <select
            value={newMember.type}
            onChange={(event) =>
              setNewMember((previous) => ({ ...previous, type: event.target.value as MemberType }))
            }
            className="h-10 rounded-lg border border-gray-200 px-3 text-sm min-w-0"
          >
            <option value="active">Actif</option>
            <option value="adherent">Adherent</option>
            <option value="honor">Honneur</option>
            <option value="benefactor">Bienfaiteur</option>
          </select>
          <input
            type="text"
            value={newMember.city}
            onChange={(event) => setNewMember((previous) => ({ ...previous, city: event.target.value }))}
            placeholder="Ville"
            className="h-10 rounded-lg border border-gray-200 px-3 text-sm min-w-0"
          />
          <select
            value={newMember.role}
            onChange={(event) =>
              setNewMember((previous) => ({ ...previous, role: event.target.value as AdminRole }))
            }
            className="h-10 rounded-lg border border-gray-200 px-3 text-sm min-w-0"
          >
            <option value="member">Membre</option>
            <option value="admin">Admin</option>
            <option value="admin-event">Admin Evenements</option>
            <option value="super-admin">Super Admin</option>
          </select>
          <button
            type="button"
            onClick={() => {
              void handleCreateMember();
            }}
            disabled={isMutating}
            className="h-10 w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#0A2540] px-4 text-sm font-semibold text-white hover:bg-[#12385a] disabled:opacity-60"
          >
            <Plus size={14} />
            Ajouter
          </button>
        </div>

        {requestError && (
          <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {requestError}
          </p>
        )}
      </section>

      <section className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-gray-100 space-y-4">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            <input
              type="text"
              value={searchValue}
              onChange={(event) => {
                setSearchValue(event.target.value);
                setPage(1);
              }}
              placeholder="Rechercher membre"
              className="h-10 w-full rounded-lg border border-gray-200 pl-9 pr-3 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={typeFilter}
              onChange={(event) => {
                setTypeFilter(event.target.value as "all" | MemberType);
                setPage(1);
              }}
              className="h-10 rounded-lg border border-gray-200 px-3 text-sm"
            >
              <option value="all">Tous types</option>
              <option value="active">Actif</option>
              <option value="adherent">Adherent</option>
              <option value="honor">Honneur</option>
              <option value="benefactor">Bienfaiteur</option>
            </select>

            <select
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value as "all" | MemberStatus);
                setPage(1);
              }}
              className="h-10 rounded-lg border border-gray-200 px-3 text-sm"
            >
              <option value="all">Tous statuts</option>
              <option value="active">Actif</option>
              <option value="pending">En cours</option>
              <option value="expired">Expire</option>
              <option value="suspended">Suspendu</option>
            </select>

            <select
              value={roleFilter}
              onChange={(event) => {
                setRoleFilter(event.target.value as "all" | AdminRole);
                setPage(1);
              }}
              className="h-10 rounded-lg border border-gray-200 px-3 text-sm"
            >
              <option value="all">Tous roles</option>
              <option value="member">Membre</option>
              <option value="admin">Admin</option>
              <option value="admin-event">Admin Evenements</option>
              <option value="super-admin">Super Admin</option>
            </select>
          </div>
        </div>

        <div className="space-y-3 p-4 md:hidden">
          {isLoadingMembers && (
            <p className="rounded-lg border border-slate-200 px-4 py-8 text-center text-sm text-slate-500">
              Chargement des membres depuis la base de données...
            </p>
          )}

          {pageRows.map((member) => (
            <MemberCard
              key={member.id}
              member={member}
              supportsExtendedStatuses={supportsExtendedStatuses}
              onStatusChange={(status) => {
                void handleSetMemberStatus(member.id, status);
              }}
              onTypeChange={(type) => {
                void handleChangeMemberType(member.id, type);
              }}
              onRoleChange={(role) => {
                void handleChangeMemberRole(member.id, role);
              }}
              onEditNetwork={() => setNetworkEditMember(member)}
              onDelete={() => {
                void handleDeleteMember(member.id);
              }}
            />
          ))}

          {!isLoadingMembers && pageRows.length === 0 && (
            <p className="rounded-lg border border-dashed border-gray-200 px-4 py-8 text-center text-sm text-gray-500">
              Aucun membre ne correspond aux criteres actuels.
            </p>
          )}
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
                <th className="px-4 py-3">Membre</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Statut</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Ville / Pays</th>
                <th className="px-4 py-3">Adhesion</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoadingMembers && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-sm text-gray-500">
                    Chargement des membres depuis la base de données...
                  </td>
                </tr>
              )}

              {pageRows.map((member) => (
                <MemberRow
                  key={member.id}
                  member={member}
                  supportsExtendedStatuses={supportsExtendedStatuses}
                  onStatusChange={(status) => {
                    void handleSetMemberStatus(member.id, status);
                  }}
                  onTypeChange={(type) => {
                    void handleChangeMemberType(member.id, type);
                  }}
                  onRoleChange={(role) => {
                    void handleChangeMemberRole(member.id, role);
                  }}
                  onEditNetwork={() => setNetworkEditMember(member)}
                  onDelete={() => {
                    void handleDeleteMember(member.id);
                  }}
                />
              ))}

              {!isLoadingMembers && pageRows.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-sm text-gray-500">
                    Aucun membre ne correspond aux criteres actuels.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="p-4 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-sm text-gray-500">
          <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-3">
            <p>
              Affichage {filteredMembers.length === 0 ? 0 : firstIndex + 1} a{" "}
              {Math.min(firstIndex + itemsPerPage, filteredMembers.length)} sur {filteredMembers.length}
            </p>
            <div className="inline-flex items-center gap-2">
              <label htmlFor="membres-page-size" className="text-xs text-gray-500">
                Lignes
              </label>
              <select
                id="membres-page-size"
                value={itemsPerPage}
                onChange={(event) => {
                  setItemsPerPage(Number(event.target.value));
                  setPage(1);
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

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((previous) => Math.max(1, previous - 1))}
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
              onClick={() => setPage((previous) => Math.min(totalPages, previous + 1))}
              disabled={safePage >= totalPages}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 text-gray-600 disabled:opacity-50"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </section>

      {networkEditMember && (
        <NetworkProfileDialog
          key={networkEditMember.id}
          member={networkEditMember}
          canEditIdentity={isSuperAdmin}
          isSaving={isMutating}
          onClose={() => setNetworkEditMember(null)}
          onSave={(payload) => handleSaveNetworkProfile(networkEditMember.id, payload)}
        />
      )}
    </div>
  );
}

function NetworkBadges({ member }: { member: AdminMember }) {
  if (!member.networkSection && !member.networkBadge && !member.title) return null;

  return (
    <div className="mt-1 flex flex-wrap items-center gap-1">
      {member.networkSection && (
        <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
          {networkSectionLabel[member.networkSection]}
        </span>
      )}
      {member.networkBadge && (
        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
          {member.networkBadge}
        </span>
      )}
      {member.title && <span className="text-[11px] text-gray-500">{member.title}</span>}
    </div>
  );
}

function NetworkProfileDialog({
  member,
  canEditIdentity,
  isSaving,
  onClose,
  onSave,
}: {
  member: AdminMember;
  canEditIdentity: boolean;
  isSaving: boolean;
  onClose: () => void;
  onSave: (payload: AdminMemberNetworkProfilePayload | AdminMemberProfilePayload) => Promise<string | null>;
}) {
  const [form, setForm] = useState({
    fullName: member.fullName ?? "",
    phone: member.phone ?? "",
    city: member.city ?? "",
    country: member.country ?? "",
    expertise: member.expertise ?? "",
    linkedinUrl: member.linkedinUrl ?? "",
    networkSection: (member.networkSection ?? "") as AdminNetworkSection | "",
    title: member.title ?? "",
    networkBadge: member.networkBadge ?? "",
    networkBio: member.networkBio ?? "",
    networkOrder: member.networkOrder != null ? String(member.networkOrder) : "",
    featuredInNetwork: Boolean(member.featuredInNetwork),
  });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const update = <K extends keyof typeof form>(field: K, value: (typeof form)[K]) =>
    setForm((previous) => ({ ...previous, [field]: value }));

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    const order = form.networkOrder.trim();
    if (order && !/^-?\d+$/.test(order)) {
      setError("L'ordre d'affichage doit être un nombre entier.");
      return;
    }

    const networkPayload: AdminMemberNetworkProfilePayload = {
      networkSection: form.networkSection || null,
      title: form.title.trim() || null,
      networkBadge: form.networkBadge.trim() || null,
      networkBio: form.networkBio.trim() || null,
      networkOrder: order ? Number(order) : null,
      featuredInNetwork: form.featuredInNetwork,
    };

    if (!canEditIdentity) {
      const message = await onSave(networkPayload);
      if (message) setError(message);
      return;
    }

    if (!form.fullName.trim()) {
      setError("Le nom complet est obligatoire.");
      return;
    }

    const linkedinUrl = form.linkedinUrl.trim();
    if (linkedinUrl && !/^https?:\/\//i.test(linkedinUrl)) {
      setError("L'URL LinkedIn doit commencer par http:// ou https://.");
      return;
    }

    const message = await onSave({
      ...networkPayload,
      fullName: form.fullName.trim(),
      phone: form.phone.trim() || null,
      city: form.city.trim() || null,
      country: form.country.trim() || null,
      expertise: form.expertise.trim() || null,
      linkedinUrl: linkedinUrl || null,
    });
    if (message) setError(message);
  };

  const fieldClass = "mt-1 h-10 w-full rounded-lg border border-gray-200 px-3 text-sm";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={(event) => {
          void handleSubmit(event);
        }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="network-profile-title"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-5 shadow-xl space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="network-profile-title" className="text-lg font-bold text-[#0A2540]">
              {canEditIdentity ? "Modifier le membre" : "Profil réseau"}
            </h2>
            <p className="text-sm text-gray-500">
              {member.fullName} — {member.email}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-gray-500 hover:bg-gray-100"
          >
            <X size={16} />
          </button>
        </div>

        {canEditIdentity && (
          <fieldset className="space-y-4 rounded-lg border border-gray-100 p-3">
            <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-gray-500">
              Informations personnelles
            </legend>

            <label className="block text-sm font-medium text-gray-700">
              Nom complet
              <input
                type="text"
                maxLength={220}
                required
                value={form.fullName}
                onChange={(event) => update("fullName", event.target.value)}
                className={fieldClass}
              />
            </label>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-gray-700">
                Téléphone
                <input
                  type="tel"
                  maxLength={80}
                  value={form.phone}
                  onChange={(event) => update("phone", event.target.value)}
                  placeholder="+221 ..."
                  className={fieldClass}
                />
              </label>

              <label className="block text-sm font-medium text-gray-700">
                Domaine d&apos;expertise
                <input
                  type="text"
                  maxLength={120}
                  value={form.expertise}
                  onChange={(event) => update("expertise", event.target.value)}
                  placeholder="IA, Data, Cybersécurité..."
                  className={fieldClass}
                />
              </label>

              <CountryCityFields
                country={form.country}
                city={form.city}
                onCountryChange={(country) => update("country", country)}
                onCityChange={(city) => update("city", city)}
                labelClassName="text-gray-700"
              />
            </div>

            <label className="block text-sm font-medium text-gray-700">
              URL LinkedIn
              <input
                type="url"
                maxLength={300}
                value={form.linkedinUrl}
                onChange={(event) => update("linkedinUrl", event.target.value)}
                placeholder="https://www.linkedin.com/in/..."
                className={fieldClass}
              />
            </label>
          </fieldset>
        )}

        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
          Profil réseau (page publique « Réseau »)
        </p>

        <label className="block text-sm font-medium text-gray-700">
          Section
          <select
            value={form.networkSection}
            onChange={(event) => update("networkSection", event.target.value as AdminNetworkSection | "")}
            className={fieldClass}
          >
            <option value="">Automatique (selon type et rôle)</option>
            <option value="BUREAU">{networkSectionLabel.BUREAU}</option>
            <option value="HONOR">{networkSectionLabel.HONOR}</option>
            <option value="MEMBER">{networkSectionLabel.MEMBER}</option>
          </select>
        </label>

        <label className="block text-sm font-medium text-gray-700">
          Poste au bureau / fonction
          <input
            type="text"
            maxLength={160}
            value={form.title}
            onChange={(event) => update("title", event.target.value)}
            placeholder="Ex. Président, Trésorière, Responsable commission Communication"
            className={fieldClass}
          />
        </label>

        <label className="block text-sm font-medium text-gray-700">
          Badge
          <input
            type="text"
            maxLength={60}
            value={form.networkBadge}
            onChange={(event) => update("networkBadge", event.target.value)}
            placeholder="Ex. Fondateur, Bureau, Commission Tech"
            className={fieldClass}
          />
        </label>

        <label className="block text-sm font-medium text-gray-700">
          Bio affichée
          <textarea
            maxLength={1200}
            rows={4}
            value={form.networkBio}
            onChange={(event) => update("networkBio", event.target.value)}
            className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
          />
        </label>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium text-gray-700">
            Ordre d&apos;affichage
            <input
              type="number"
              step={1}
              value={form.networkOrder}
              onChange={(event) => update("networkOrder", event.target.value)}
              placeholder="1 = en premier"
              className={fieldClass}
            />
          </label>

          <label className="flex items-center gap-2 self-end pb-2 text-sm font-medium text-gray-700">
            <input
              type="checkbox"
              checked={form.featuredInNetwork}
              onChange={(event) => update("featuredInNetwork", event.target.checked)}
              className="h-4 w-4 rounded border-gray-300"
            />
            Mis en avant
          </label>
        </div>

        {error && (
          <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</p>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-lg border border-gray-200 px-4 text-sm font-semibold text-gray-700 hover:bg-gray-50"
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="h-10 rounded-lg bg-[#0A2540] px-4 text-sm font-semibold text-white hover:bg-[#12385a] disabled:opacity-60"
          >
            {isSaving ? "Enregistrement..." : "Enregistrer"}
          </button>
        </div>
      </form>
    </div>
  );
}

function MemberCard({
  member,
  supportsExtendedStatuses,
  onStatusChange,
  onTypeChange,
  onRoleChange,
  onEditNetwork,
  onDelete,
}: {
  member: AdminMember;
  supportsExtendedStatuses: boolean;
  onStatusChange: (status: MemberStatus) => void;
  onTypeChange: (type: MemberType) => void;
  onRoleChange: (role: AdminRole) => void;
  onEditNetwork: () => void;
  onDelete: () => void;
}) {
  return (
    <article className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold text-gray-900">{member.fullName}</p>
          <p className="truncate text-sm text-gray-600">{member.email}</p>
          {member.phone && (
            <a href={`tel:${member.phone.replace(/\s+/g, "")}`} className="text-sm font-medium text-[#16A34A]">
              {member.phone}
            </a>
          )}
          <NetworkBadges member={member} />
        </div>

        <MemberActionsMenu
          member={member}
          supportsExtendedStatuses={supportsExtendedStatuses}
          onStatusChange={onStatusChange}
          onEditNetwork={onEditNetwork}
          onDelete={onDelete}
        />
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
        <label className="rounded-lg bg-gray-50 p-2">
          <p className="text-[11px] uppercase tracking-wide text-gray-400">Type</p>
          <select
            value={member.type ?? ""}
            onChange={(event) => onTypeChange(event.target.value as MemberType)}
            className="mt-1 h-8 w-full rounded-md border border-gray-200 px-2 text-xs"
          >
            <option value="">—</option>
            <option value="active">{typeLabel.active}</option>
            <option value="adherent">{typeLabel.adherent}</option>
            <option value="honor">{typeLabel.honor}</option>
            <option value="benefactor">{typeLabel.benefactor}</option>
          </select>
        </label>

        <label className="rounded-lg bg-gray-50 p-2">
          <p className="text-[11px] uppercase tracking-wide text-gray-400">Role</p>
          <select
            value={member.role}
            onChange={(event) => onRoleChange(event.target.value as AdminRole)}
            className="mt-1 h-8 w-full rounded-md border border-gray-200 px-2 text-xs"
          >
            <option value="member">{roleLabel.member}</option>
            <option value="admin">{roleLabel.admin}</option>
            <option value="admin-event">{roleLabel["admin-event"]}</option>
            <option value="super-admin">{roleLabel["super-admin"]}</option>
          </select>
        </label>

        <div className="rounded-lg bg-gray-50 p-2">
          <p className="text-[11px] uppercase tracking-wide text-gray-400">Statut</p>
          {member.status ? (
            <span
              className={`mt-1 inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${getStatusBadgeClass(member.status)}`}
            >
              {statusLabel[member.status]}
            </span>
          ) : (
            <span className="mt-1 text-xs text-gray-400">—</span>
          )}
        </div>

        <div className="rounded-lg bg-gray-50 p-2">
          <p className="text-[11px] uppercase tracking-wide text-gray-400">Ville / Pays</p>
          <p className="mt-1 font-medium text-gray-700">{formatMemberLocation(member)}</p>
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500">Adhesion: {formatDate(member.joinedAt)}</p>
    </article>
  );
}

function MemberRow({
  member,
  supportsExtendedStatuses,
  onStatusChange,
  onTypeChange,
  onRoleChange,
  onEditNetwork,
  onDelete,
}: {
  member: AdminMember;
  supportsExtendedStatuses: boolean;
  onStatusChange: (status: MemberStatus) => void;
  onTypeChange: (type: MemberType) => void;
  onRoleChange: (role: AdminRole) => void;
  onEditNetwork: () => void;
  onDelete: () => void;
}) {
  return (
    <tr className="hover:bg-gray-50">
      <td className="px-4 py-4">
        <p className="font-semibold text-gray-900">{member.fullName}</p>
        <p className="text-xs text-gray-500">{member.email}</p>
        {member.phone && <p className="text-xs text-gray-500">{member.phone}</p>}
        <NetworkBadges member={member} />
      </td>
      <td className="px-4 py-4">
        <select
          value={member.type ?? ""}
          onChange={(event) => onTypeChange(event.target.value as MemberType)}
          className="h-8 rounded-md border border-gray-200 px-2 text-xs"
        >
          <option value="">—</option>
          <option value="active">{typeLabel.active}</option>
          <option value="adherent">{typeLabel.adherent}</option>
          <option value="honor">{typeLabel.honor}</option>
          <option value="benefactor">{typeLabel.benefactor}</option>
        </select>
      </td>
      <td className="px-4 py-4">
        {member.status ? (
          <span
            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusBadgeClass(member.status)}`}
          >
            {statusLabel[member.status]}
          </span>
        ) : (
          <span className="text-xs text-gray-400">—</span>
        )}
      </td>
      <td className="px-4 py-4">
        <select
          value={member.role}
          onChange={(event) => onRoleChange(event.target.value as AdminRole)}
          className="h-8 rounded-md border border-gray-200 px-2 text-xs"
        >
          <option value="member">{roleLabel.member}</option>
          <option value="admin">{roleLabel.admin}</option>
          <option value="admin-event">{roleLabel["admin-event"]}</option>
          <option value="super-admin">{roleLabel["super-admin"]}</option>
        </select>
      </td>
      <td className="px-4 py-4 text-sm text-gray-600">{formatMemberLocation(member)}</td>
      <td className="px-4 py-4 text-sm text-gray-500">{formatDate(member.joinedAt)}</td>
      <td className="px-4 py-4 text-right">
        <MemberActionsMenu
          member={member}
          supportsExtendedStatuses={supportsExtendedStatuses}
          onStatusChange={onStatusChange}
          onEditNetwork={onEditNetwork}
          onDelete={onDelete}
        />
      </td>
    </tr>
  );
}

function MemberActionsMenu({
  member,
  supportsExtendedStatuses,
  onStatusChange,
  onEditNetwork,
  onDelete,
}: {
  member: AdminMember;
  supportsExtendedStatuses: boolean;
  onStatusChange: (status: MemberStatus) => void;
  onEditNetwork: () => void;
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
        {STATUS_ACTIONS.map((action) => (
          (() => {
            const isUnsupportedOnProd =
              !supportsExtendedStatuses && (action.value === "pending" || action.value === "expired");

            return (
          <button
            key={action.value}
            type="button"
            onClick={(event) => {
              if (isUnsupportedOnProd) {
                closeMenu(event.currentTarget);
                return;
              }
              onStatusChange(action.value);
              closeMenu(event.currentTarget);
            }}
            className={`flex w-full items-center justify-between rounded-md px-2.5 py-2 text-xs font-semibold ${
              isUnsupportedOnProd
                ? "cursor-not-allowed text-gray-400"
                : "text-gray-700 hover:bg-gray-100"
            }`}
            disabled={isUnsupportedOnProd}
          >
            <span>{isUnsupportedOnProd ? `${action.label} (indispo)` : action.label}</span>
            {member.status === action.value && <Check size={13} className="text-emerald-600" />}
          </button>
            );
          })()
        ))}

        <div className="my-1 h-px bg-gray-100" />

        <button
          type="button"
          onClick={(event) => {
            onEditNetwork();
            closeMenu(event.currentTarget);
          }}
          className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-100"
        >
          <Award size={13} />
          Modifier le profil
        </button>

        <div className="my-1 h-px bg-gray-100" />

        <button
          type="button"
          onClick={(event) => {
            onDelete();
            closeMenu(event.currentTarget);
          }}
          className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
        >
          <Trash2 size={13} />
          Supprimer
        </button>
      </div>
    </details>
  );
}
