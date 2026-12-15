"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { displayDate } from "@/lib/schedule";

const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function isoDate(year: number, monthIndex: number, day: number) {
  return `${year}-${pad(monthIndex + 1)}-${pad(day)}`;
}

function monthLabel(year: number, monthIndex: number) {
  return new Date(Date.UTC(year, monthIndex, 1)).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function buildWeeks(year: number, monthIndex: number) {
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const weeks: (string | null)[][] = [];
  let row: (string | null)[] = new Array(6).fill(null);

  for (let d = 1; d <= daysInMonth; d++) {
    const dow = new Date(Date.UTC(year, monthIndex, d)).getUTCDay();
    if (dow === 0) continue; // Hide Sundays completely
    const col = dow - 1; // Mon=0 .. Sat=5
    if (col === 0 && row.some(Boolean)) {
      weeks.push(row);
      row = new Array(6).fill(null);
    }
    row[col] = isoDate(year, monthIndex, d);
  }
  if (row.some(Boolean)) weeks.push(row);
  return weeks;
}

export function AppointmentDatePicker({
  id,
  value,
  minDate,
  onChange,
  buttonRef,
  describedBy,
  className,
}: {
  id: string;
  value: string;
  minDate: string;
  onChange: (day: string) => void;
  buttonRef?: RefObject<HTMLButtonElement | null>;
  describedBy?: string;
  className: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  const anchor = value || minDate || "2026-01-01";
  const [anchorYear, anchorMonth] = anchor.split("-").map(Number);
  const [view, setView] = useState<{ year: number; month: number }>({
    year: anchorYear || 2026,
    month: (anchorMonth || 1) - 1,
  });

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const weeks = buildWeeks(view.year, view.month);
  const minYear = Number(minDate.slice(0, 4)) || view.year;
  const minMonth = (Number(minDate.slice(5, 7)) || 1) - 1;
  const canGoPrev = !minDate || view.year > minYear || (view.year === minYear && view.month > minMonth);

  function shiftMonth(delta: number) {
    setView((prev) => {
      const next = new Date(Date.UTC(prev.year, prev.month + delta, 1));
      return { year: next.getUTCFullYear(), month: next.getUTCMonth() };
    });
  }

  return (
    <div ref={containerRef} className="relative">
      <input type="hidden" name="preferredDate" value={value} />
      <button
        ref={buttonRef}
        id={id}
        type="button"
        aria-expanded={open}
        aria-describedby={describedBy}
        onClick={() => {
          if (!open && anchorYear && anchorMonth) {
            setView({ year: anchorYear, month: anchorMonth - 1 });
          }
          setOpen((v) => !v);
        }}
        className={`${className} flex items-center justify-between text-left`}
      >
        <span className={value ? "text-deep-green" : "text-deep-green/60"}>
          {value ? displayDate(value) : "Select a date (Mon – Sat)"}
        </span>
        <Calendar className="h-4 w-4 shrink-0 text-deep-green/75" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Choose appointment date (Monday to Saturday)"
          className="mt-2 border border-deep-green bg-cream p-4 shadow-lg sm:absolute sm:left-0 sm:z-30 sm:w-80"
        >
          <div className="mb-3 flex items-center justify-between">
            <button
              type="button"
              disabled={!canGoPrev}
              aria-label="Previous month"
              onClick={() => shiftMonth(-1)}
              className="flex h-8 w-8 items-center justify-center border border-deep-green/30 text-deep-green transition-colors hover:bg-taupe-soft disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-sm font-medium tracking-wide text-deep-green">
              {monthLabel(view.year, view.month)}
            </span>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => shiftMonth(1)}
              className="flex h-8 w-8 items-center justify-center border border-deep-green/30 text-deep-green transition-colors hover:bg-taupe-soft"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mb-1.5 grid grid-cols-6 gap-1 text-center text-[11px] font-medium uppercase tracking-wider text-deep-green/70">
            {weekdays.map((w) => (
              <div key={w} className="py-1">
                {w}
              </div>
            ))}
          </div>

          <div className="space-y-1">
            {weeks.map((week, wi) => (
              <div key={wi} className="grid grid-cols-6 gap-1">
                {week.map((iso, ci) => {
                  if (!iso) return <div key={ci} />;
                  const disabled = Boolean(minDate && iso < minDate);
                  const selected = value === iso;
                  const dayNum = Number(iso.slice(8, 10));
                  return (
                    <button
                      key={iso}
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        onChange(iso);
                        setOpen(false);
                      }}
                      className={`h-9 text-sm transition-colors ${
                        selected
                          ? "bg-forest font-medium text-cream"
                          : disabled
                            ? "cursor-not-allowed text-deep-green/30"
                            : "text-deep-green hover:bg-taupe-soft"
                      }`}
                    >
                      {dayNum}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
