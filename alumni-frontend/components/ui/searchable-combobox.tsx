"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface SearchableFilterComboboxProps {
  id: string;
  label: string;
  ariaLabel: string;
  allLabel: string;
  searchPlaceholder: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
  className?: string;
}

export function SearchableFilterCombobox({
  id,
  label,
  ariaLabel,
  allLabel,
  searchPlaceholder,
  value,
  options,
  onChange,
  className,
}: SearchableFilterComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Include active value even if temporarily outside fetched facet list
  const allOptions = useMemo(() => {
    if (!value) return options;
    const exists = options.some(
      (opt) => opt.toLowerCase() === value.toLowerCase()
    );
    return exists ? options : [value, ...options];
  }, [options, value]);

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allOptions;
    return allOptions.filter((opt) => opt.toLowerCase().includes(q));
  }, [allOptions, query]);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      const timer = setTimeout(() => searchInputRef.current?.focus(), 0);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [open]);

  const handleSelect = (nextValue: string) => {
    onChange(nextValue);
    setOpen(false);
    setQuery("");
  };

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <label
        htmlFor={id}
        className="block text-xs font-medium text-slate-600 mb-1.5"
      >
        {label}
      </label>

      <Button
        id={id}
        type="button"
        variant="outline"
        role="combobox"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-controls={`${id}-listbox`}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "w-full h-9 px-3 justify-between font-normal text-xs bg-white border-slate-200 hover:bg-slate-50 shadow-none text-slate-900",
          !value && "text-slate-600"
        )}
      >
        <span className="truncate text-left">{value || allLabel}</span>
        <ChevronDown
          className={cn(
            "w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform",
            open && "rotate-180"
          )}
        />
      </Button>

      {open && (
        <div
          id={`${id}-listbox`}
          role="listbox"
          aria-label={`${label} options`}
          className="absolute left-0 right-0 z-50 mt-1.5 rounded-lg border border-slate-200 bg-white shadow-lg overflow-hidden"
        >
          <div className="p-2 border-b border-slate-100">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                className="h-8 pl-8 pr-7 text-xs bg-slate-50 border-slate-200 shadow-none focus-visible:ring-1"
              />
              {query && (
                <button
                  type="button"
                  aria-label="Clear filter search"
                  onClick={() => setQuery("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
            <div className="mt-1.5 px-1 flex items-center justify-between text-[11px] text-slate-400 tabular-nums">
              <span>
                {filteredOptions.length} of {allOptions.length} options
              </span>
              {value && (
                <button
                  type="button"
                  onClick={() => handleSelect("")}
                  className="text-blue-700 hover:underline font-medium cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          <div className="max-h-56 overflow-y-auto py-1">
            <button
              type="button"
              role="option"
              aria-selected={!value}
              onClick={() => handleSelect("")}
              className={cn(
                "w-full px-3 py-1.5 text-left text-xs flex items-center justify-between gap-2 hover:bg-slate-50 cursor-pointer",
                !value ? "font-semibold text-slate-900 bg-slate-50/80" : "text-slate-600"
              )}
            >
              <span className="truncate">{allLabel}</span>
              {!value && <Check className="w-3.5 h-3.5 text-blue-700 shrink-0" />}
            </button>

            {filteredOptions.length === 0 ? (
              <p className="px-3 py-4 text-center text-xs text-slate-500">
                No matching {label.toLowerCase()}
              </p>
            ) : (
              filteredOptions.map((option) => {
                const selected = option.toLowerCase() === value.toLowerCase();
                return (
                  <button
                    key={option}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => handleSelect(option)}
                    className={cn(
                      "w-full px-3 py-1.5 text-left text-xs flex items-center justify-between gap-2 hover:bg-slate-50 cursor-pointer",
                      selected
                        ? "font-semibold text-slate-900 bg-blue-50/60"
                        : "text-slate-700"
                    )}
                  >
                    <span className="truncate">{option}</span>
                    {selected && (
                      <Check className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
