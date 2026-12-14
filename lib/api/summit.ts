import { apiRequest, normalizeApiUrl } from "@/lib/api/client";
import {
  normalizeSummitContent,
  type SummitContent,
  type SummitPageData,
  type SummitStatus,
} from "@/lib/summit-data";

type ApiSummitPage = {
  slug: string;
  title: string;
  status: string | null;
  current: boolean;
  content: unknown;
  createdAt: string | null;
  updatedAt: string | null;
};

export type SummitPageSummary = {
  slug: string;
  title: string;
  status: SummitStatus;
  current: boolean;
  updatedAt: string | null;
};

type UploadedFile = {
  url: string;
  filename: string;
  contentType: string;
  size: number;
};

const toStatus = (value: string | null | undefined): SummitStatus => (value === "published" ? "published" : "draft");

function normalizeSummitPage(page: ApiSummitPage): SummitPageData {
  return {
    slug: page.slug,
    title: page.title,
    status: toStatus(page.status),
    current: Boolean(page.current),
    content: normalizeSummitContent(page.content),
    updatedAt: page.updatedAt,
  };
}

// ── Public ─────────────────────────────────────────────────────────────────

export async function getCurrentSummitPage() {
  return normalizeSummitPage(await apiRequest<ApiSummitPage>("/api/showcase/summit/current"));
}

export async function getSummitPage(slug: string) {
  return normalizeSummitPage(
    await apiRequest<ApiSummitPage>(`/api/showcase/summit/${encodeURIComponent(slug)}`),
  );
}

export async function listPublishedSummitEditions() {
  const items = await apiRequest<SummitPageSummary[]>("/api/showcase/summit");
  return items.map((item) => ({ ...item, status: toStatus(item.status) }));
}

// ── Admin ──────────────────────────────────────────────────────────────────

export async function listSummitPagesForAdmin() {
  const items = await apiRequest<SummitPageSummary[]>("/api/admin/summit");
  return items.map((item) => ({ ...item, status: toStatus(item.status) }));
}

export async function getSummitPageForAdmin(slug: string) {
  return normalizeSummitPage(await apiRequest<ApiSummitPage>(`/api/admin/summit/${encodeURIComponent(slug)}`));
}

export type UpsertSummitPageInput = {
  slug: string;
  title: string;
  status: SummitStatus;
  current: boolean;
  content: SummitContent;
};

export async function upsertSummitPage(input: UpsertSummitPageInput) {
  const page = await apiRequest<ApiSummitPage>(`/api/admin/summit/${encodeURIComponent(input.slug)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      title: input.title,
      status: input.status,
      current: input.current,
      content: input.content,
    }),
  });
  return normalizeSummitPage(page);
}

export function deleteSummitPage(slug: string) {
  return apiRequest<{ message: string }>(`/api/admin/summit/${encodeURIComponent(slug)}`, { method: "DELETE" });
}

async function uploadSummitFile(kind: "image" | "video", file: File) {
  const formData = new FormData();
  formData.append("file", file);
  const uploaded = await apiRequest<UploadedFile>(`/api/admin/summit/upload-${kind}`, {
    method: "POST",
    body: formData,
  });
  return { ...uploaded, url: normalizeApiUrl(uploaded.url) ?? uploaded.url };
}

export const uploadSummitImage = (file: File) => uploadSummitFile("image", file);
export const uploadSummitVideo = (file: File) => uploadSummitFile("video", file);
