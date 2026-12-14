"use client";

import { useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ChevronDown, Loader2, Plus, Trash2, Upload } from "lucide-react";

export const inputClass =
  "h-10 w-full rounded-lg border border-gray-200 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A] focus:border-transparent";
export const textareaClass =
  "w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A] focus:border-transparent";

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-gray-600">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-gray-400">{hint}</span>}
    </label>
  );
}

export function TextInput({
  label,
  value,
  onChange,
  placeholder,
  hint,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  hint?: string;
  type?: string;
}) {
  return (
    <Field label={label} hint={hint}>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className={inputClass}
      />
    </Field>
  );
}

export function TextArea({
  label,
  value,
  onChange,
  rows = 3,
  placeholder,
  hint,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  placeholder?: string;
  hint?: string;
}) {
  return (
    <Field label={label} hint={hint}>
      <textarea
        value={value}
        rows={rows}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className={textareaClass}
      />
    </Field>
  );
}

export function SelectInput<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
}) {
  return (
    <Field label={label}>
      <select value={value} onChange={(event) => onChange(event.target.value as T)} className={`${inputClass} bg-white`}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

/** Champ URL + bouton de téléversement (image ou vidéo). */
export function UploadInput({
  label,
  value,
  onChange,
  onUpload,
  accept,
  hint,
  placeholder,
  preview = "image",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onUpload: (file: File) => Promise<string>;
  accept: string;
  hint?: string;
  placeholder?: string;
  preview?: "image" | "none";
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setIsUploading(true);
    setError(null);
    try {
      onChange(await onUpload(file));
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Échec du téléversement.");
    } finally {
      setIsUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <Field label={label} hint={hint}>
      <div className="flex gap-2">
        {preview === "image" && value && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="" className="h-10 w-10 shrink-0 rounded-lg border border-gray-200 object-cover" />
        )}
        <input
          type="text"
          value={value}
          placeholder={placeholder ?? "https://..."}
          onChange={(event) => onChange(event.target.value)}
          className={inputClass}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={isUploading}
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-gray-200 px-3 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-60"
        >
          {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
          <span className="hidden sm:inline">Téléverser</span>
        </button>
        <input
          ref={fileRef}
          type="file"
          accept={accept}
          className="hidden"
          onChange={(event) => void handleFile(event.target.files?.[0])}
        />
      </div>
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </Field>
  );
}

export function SectionCard({
  title,
  description,
  count,
  defaultOpen = false,
  children,
}: {
  title: string;
  description?: string;
  count?: number;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section className="rounded-xl border border-gray-100 bg-white shadow-sm">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-4 p-5 text-left"
      >
        <span>
          <span className="flex items-center gap-2 text-lg font-bold text-[#0A2540]">
            {title}
            {typeof count === "number" && (
              <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-600">{count}</span>
            )}
          </span>
          {description && <span className="mt-0.5 block text-sm text-gray-500">{description}</span>}
        </span>
        <ChevronDown className={`h-5 w-5 shrink-0 text-gray-400 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && <div className="border-t border-gray-100 p-5">{children}</div>}
    </section>
  );
}

/** Liste éditable générique : ajout, suppression, réordonnancement. */
export function ListEditor<T>({
  items,
  onChange,
  createItem,
  renderItem,
  itemTitle,
  addLabel,
  emptyLabel = "Aucun élément pour le moment.",
}: {
  items: T[];
  onChange: (items: T[]) => void;
  createItem: () => T;
  renderItem: (item: T, update: (patch: Partial<T>) => void, index: number) => ReactNode;
  itemTitle: (item: T, index: number) => string;
  addLabel: string;
  emptyLabel?: string;
}) {
  const update = (index: number, patch: Partial<T>) =>
    onChange(items.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  const remove = (index: number) => onChange(items.filter((_, i) => i !== index));
  const move = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  return (
    <div className="space-y-3">
      {items.length === 0 && <p className="text-sm text-gray-500">{emptyLabel}</p>}
      {items.map((item, index) => (
        <div key={index} className="rounded-xl border border-gray-200 p-3">
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="truncate text-sm font-semibold text-[#0A2540]">
              <span className="mr-2 text-gray-400">#{index + 1}</span>
              {itemTitle(item, index) || "Sans titre"}
            </p>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                aria-label="Monter"
                onClick={() => move(index, -1)}
                disabled={index === 0}
                className="rounded-md p-1.5 text-gray-500 hover:bg-gray-100 disabled:opacity-30"
              >
                <ArrowUp className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Descendre"
                onClick={() => move(index, 1)}
                disabled={index === items.length - 1}
                className="rounded-md p-1.5 text-gray-500 hover:bg-gray-100 disabled:opacity-30"
              >
                <ArrowDown className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Supprimer"
                onClick={() => remove(index)}
                className="rounded-md p-1.5 text-red-500 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
          {renderItem(item, (patch) => update(index, patch), index)}
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...items, createItem()])}
        className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-[#16A34A] px-3 py-2 text-sm font-medium text-[#16A34A] hover:bg-green-50"
      >
        <Plus className="h-4 w-4" />
        {addLabel}
      </button>
    </div>
  );
}

/** Liste de chaînes simples (objectifs, infos pratiques). */
export function StringListEditor({
  items,
  onChange,
  addLabel,
  placeholder,
}: {
  items: string[];
  onChange: (items: string[]) => void;
  addLabel: string;
  placeholder?: string;
}) {
  return (
    <div className="space-y-2">
      {items.map((item, index) => (
        <div key={index} className="flex gap-2">
          <input
            type="text"
            value={item}
            placeholder={placeholder}
            onChange={(event) => onChange(items.map((value, i) => (i === index ? event.target.value : value)))}
            className={inputClass}
          />
          <button
            type="button"
            aria-label="Supprimer"
            onClick={() => onChange(items.filter((_, i) => i !== index))}
            className="rounded-lg p-2 text-red-500 hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...items, ""])}
        className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-[#16A34A] px-3 py-2 text-sm font-medium text-[#16A34A] hover:bg-green-50"
      >
        <Plus className="h-4 w-4" />
        {addLabel}
      </button>
    </div>
  );
}
