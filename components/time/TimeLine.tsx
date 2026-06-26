"use client";
import { useState } from "react";
import { TimeIcon, CalendarIcon } from "@/components/ui/Icons";
import PostFeed from "@/components/feed/PostFeed";
import { format, subDays, subMonths, subYears, isToday, isYesterday } from "date-fns";

interface TimelineProps {
  placeId: string;
}

const PRESETS = [
  { label: "Today", days: 0 },
  { label: "Yesterday", days: 1 },
  { label: "1 Week Ago", days: 7 },
  { label: "1 Month Ago", days: 30 },
  { label: "1 Year Ago", days: 365 },
];

export default function TimeLine({ placeId }: TimelineProps) {
  const [selectedDate, setSelectedDate] = useState<string>(format(new Date(), "yyyy-MM-dd"));
  const [customDate, setCustomDate] = useState<string>("");

  const setPreset = (days: number) => {
    const d = subDays(new Date(), days);
    const dateStr = format(d, "yyyy-MM-dd");
    setSelectedDate(dateStr);
    setCustomDate(dateStr);
  };

  const today = format(new Date(), "yyyy-MM-dd");
  const selectedLabel = selectedDate === today ? "Today" :
    selectedDate === format(subDays(new Date(), 1), "yyyy-MM-dd") ? "Yesterday" :
    format(new Date(selectedDate + "T12:00:00"), "MMMM d, yyyy");

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-bg-border shrink-0">
        <div className="flex items-center gap-2 mb-3">
          <TimeIcon size={16} className="text-primary" />
          <span className="text-sm font-semibold text-text">Time Layer</span>
        </div>
        <p className="text-xs text-text-muted mb-3">Travel back in time and see what this place looked like on any day.</p>

        {/* Presets */}
        <div className="flex flex-wrap gap-2 mb-3">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              onClick={() => setPreset(p.days)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                selectedDate === format(subDays(new Date(), p.days), "yyyy-MM-dd")
                  ? "bg-primary text-white"
                  : "bg-bg-elevated text-text-muted hover:text-text border border-bg-border"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Custom date picker */}
        <input
          type="date"
          value={customDate}
          max={today}
          onChange={(e) => {
            setCustomDate(e.target.value);
            if (e.target.value) setSelectedDate(e.target.value);
          }}
          className="w-full bg-bg-elevated border border-bg-border rounded-xl px-4 py-2.5 text-sm text-text focus:border-primary/50 transition-all"
        />
      </div>

      {/* Posts for selected date */}
      <div className="flex-1 overflow-y-auto">
        <div className="px-4 py-3 sticky top-0 bg-bg-surface border-b border-bg-border z-10">
          <p className="text-xs font-semibold text-primary flex items-center gap-2">
            <CalendarIcon size={12} />
            {selectedLabel}
          </p>
        </div>
        <PostFeed placeId={placeId} dateFilter={selectedDate} />
      </div>
    </div>
  );
}
