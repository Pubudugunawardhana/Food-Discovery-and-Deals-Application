"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDownWideNarrow, Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/format";

/** Rounded sort dropdown in the site's style (replaces the native <select>). */
export function SortMenu<T extends string>({
  value,
  options,
  onChange,
  label = "Sort",
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const current = options.find((o) => o.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const pick = (v: T) => {
    onChange(v);
    setOpen(false);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") return setOpen(false);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) {
        setActive(options.indexOf(current));
        return setOpen(true);
      }
      setActive((i) => (i + (e.key === "ArrowDown" ? 1 : options.length - 1)) % options.length);
    }
    if ((e.key === "Enter" || e.key === " ") && open) {
      e.preventDefault();
      pick(options[active].value);
    }
  };

  return (
    <div ref={root} className="relative" onKeyDown={onKey}>
      <button
        type="button"
        onClick={() => {
          setActive(options.indexOf(current));
          setOpen((o) => !o);
        }}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${label}: ${current.label}`}
        className={cn(
          "flex h-10 items-center gap-2 rounded-full bg-surface pl-3 pr-3 text-sm font-semibold text-cocoa shadow-sm outline-none ring-1 transition focus-visible:ring-2 focus-visible:ring-deal-orange",
          open ? "ring-cocoa/30" : "ring-cocoa/10 hover:ring-cocoa/30",
        )}
      >
        <ArrowDownWideNarrow className="h-4 w-4 text-cocoa-500" />
        {current.label}
        <ChevronDown className={cn("h-4 w-4 text-cocoa-300 transition", open && "rotate-180")} />
      </button>

      {open && (
        <ul
          role="listbox"
          className="absolute right-0 top-full z-40 mt-2 min-w-[12rem] overflow-hidden rounded-2xl bg-surface p-1.5 shadow-card ring-1 ring-cocoa/10"
        >
          {options.map((o, i) => {
            const selected = o.value === value;
            return (
              <li
                key={o.value}
                role="option"
                aria-selected={selected}
                onMouseEnter={() => setActive(i)}
                onClick={() => pick(o.value)}
                className={cn(
                  "flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm transition",
                  selected ? "font-extrabold text-deal-red" : "font-semibold text-cocoa",
                  i === active && "bg-cream-200",
                )}
              >
                {o.label}
                {selected && <Check className="h-4 w-4" strokeWidth={3} />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
