"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Loader2, Search } from "lucide-react";
import { matchesSearch } from "@/lib/geo";

export type SearchableOption = {
  value: string;
  label: string;
  prefix?: string;
};

const MAX_VISIBLE_OPTIONS = 200;

type SearchableSelectProps = {
  label: string;
  value: string;
  options: SearchableOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  disabled?: boolean;
  loading?: boolean;
  /** Autorise une valeur saisie librement si elle n'existe pas dans la liste. */
  allowCustomValue?: boolean;
  required?: boolean;
  labelClassName?: string;
};

export default function SearchableSelect({
  label,
  value,
  options,
  onChange,
  placeholder = "Sélectionner",
  searchPlaceholder = "Rechercher...",
  emptyMessage = "Aucun résultat.",
  disabled = false,
  loading = false,
  allowCustomValue = false,
  required = false,
  labelClassName,
}: SearchableSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();

  const selectedOption = options.find((option) => option.value === value);

  const filteredOptions = useMemo(
    () => options.filter((option) => matchesSearch(option.label, query)).slice(0, MAX_VISIBLE_OPTIONS),
    [options, query],
  );

  const trimmedQuery = query.trim();
  const canUseCustomValue =
    allowCustomValue &&
    trimmedQuery.length > 0 &&
    !options.some((option) => option.label.toLowerCase() === trimmedQuery.toLowerCase());

  const itemCount = filteredOptions.length + (canUseCustomValue ? 1 : 0);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    searchRef.current?.focus();
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${highlightedIndex}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [highlightedIndex]);

  const open = () => {
    if (disabled) return;
    setQuery("");
    setHighlightedIndex(0);
    setIsOpen(true);
  };

  const select = (nextValue: string) => {
    onChange(nextValue);
    setIsOpen(false);
  };

  const selectHighlighted = () => {
    if (highlightedIndex < filteredOptions.length) {
      const option = filteredOptions[highlightedIndex];
      if (option) select(option.value);
    } else if (canUseCustomValue) {
      select(trimmedQuery);
    }
  };

  const handleSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setHighlightedIndex((index) => Math.min(index + 1, Math.max(itemCount - 1, 0)));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setHighlightedIndex((index) => Math.max(index - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      selectHighlighted();
    } else if (event.key === "Escape") {
      event.preventDefault();
      setIsOpen(false);
    }
  };

  const displayLabel = selectedOption
    ? `${selectedOption.prefix ? `${selectedOption.prefix} ` : ""}${selectedOption.label}`
    : value;

  return (
    <div ref={containerRef} className="relative text-sm font-medium text-slate-700">
      <span className={labelClassName}>
        {label}
        {required && <span className="text-rose-500"> *</span>}
      </span>
      <button
        type="button"
        onClick={() => (isOpen ? setIsOpen(false) : open())}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listId}
        className="mt-1.5 flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left text-sm focus:outline-none focus:ring-2 focus:ring-brand-green disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400"
      >
        <span className={`truncate font-normal ${displayLabel ? "text-slate-700" : "text-slate-400"}`}>
          {displayLabel || placeholder}
        </span>
        {loading ? (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-slate-400" aria-hidden="true" />
        ) : (
          <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
        )}
      </button>

      {isOpen && (
        <div className="absolute left-0 right-0 z-30 mt-1 rounded-xl border border-slate-200 bg-white shadow-lg">
          <div className="relative border-b border-slate-100 p-2">
            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              ref={searchRef}
              type="text"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setHighlightedIndex(0);
              }}
              onKeyDown={handleSearchKeyDown}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              className="w-full rounded-lg border border-slate-200 py-2 pl-8 pr-3 text-sm font-normal text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-green"
            />
          </div>

          <ul id={listId} ref={listRef} role="listbox" className="max-h-60 overflow-y-auto py-1">
            {filteredOptions.map((option, index) => {
              const isSelected = option.value === value;
              return (
                <li
                  key={option.value}
                  data-index={index}
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setHighlightedIndex(index)}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => select(option.value)}
                  className={`flex cursor-pointer items-center justify-between gap-2 px-3 py-2 text-sm font-normal ${
                    index === highlightedIndex ? "bg-brand-green-soft/50 text-slate-900" : "text-slate-700"
                  }`}
                >
                  <span className="truncate">
                    {option.prefix && <span className="mr-2">{option.prefix}</span>}
                    {option.label}
                  </span>
                  {isSelected && <Check className="h-4 w-4 shrink-0 text-brand-green" aria-hidden="true" />}
                </li>
              );
            })}

            {canUseCustomValue && (
              <li
                data-index={filteredOptions.length}
                role="option"
                aria-selected={false}
                onMouseEnter={() => setHighlightedIndex(filteredOptions.length)}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => select(trimmedQuery)}
                className={`cursor-pointer px-3 py-2 text-sm font-normal ${
                  highlightedIndex === filteredOptions.length
                    ? "bg-brand-green-soft/50 text-slate-900"
                    : "text-slate-700"
                }`}
              >
                Utiliser « {trimmedQuery} »
              </li>
            )}

            {itemCount === 0 && (
              <li className="px-3 py-3 text-sm font-normal text-slate-500">
                {loading ? "Chargement..." : emptyMessage}
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
