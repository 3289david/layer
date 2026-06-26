"use client";
import { useState, useEffect } from "react";
import { CalendarIcon, UsersIcon, ClockIcon, PlusIcon, CheckIcon } from "@/components/ui/Icons";
import Button from "@/components/ui/Button";
import { useAuth } from "@/hooks/useAuth";
import { getStoredToken } from "@/hooks/useAuth";
import { toast } from "@/components/ui/Toast";
import { format, formatDistanceToNow } from "date-fns";
import CreateEventModal from "./CreateEventModal";

interface Event {
  id: string;
  title: string;
  description?: string;
  startsAt: string;
  endsAt: string;
  category: string;
  imageUrl?: string;
  attendee_count?: number;
  _count?: { attendees: number };
  user: { id: string; username: string; name: string; avatar?: string };
  attendees?: Array<{ user: { id: string; username: string; name: string } }>;
  maxAttendees?: number;
}

export default function EventsList({ placeId, userLat, userLng }: { placeId: string; userLat: number; userLng: number }) {
  const { user } = useAuth();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [attending, setAttending] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetch(`/api/events?placeId=${placeId}&upcoming=true`)
      .then((r) => r.json())
      .then(({ events }) => { setEvents(events || []); setLoading(false); })
      .catch(() => setLoading(false));
  }, [placeId]);

  const toggleAttend = async (eventId: string) => {
    const token = getStoredToken();
    if (!token) { toast("Sign in to attend events", "error"); return; }

    const res = await fetch(`/api/events/${eventId}/attend`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });

    if (res.ok) {
      const { attending: a, count } = await res.json();
      setAttending((prev) => {
        const next = new Set(prev);
        a ? next.add(eventId) : next.delete(eventId);
        return next;
      });
      setEvents((prev) => prev.map((e) => e.id === eventId ? { ...e, attendee_count: count } : e));
      toast(a ? "Joined event!" : "Left event", a ? "success" : "info");
    }
  };

  if (loading) {
    return (
      <div className="p-4 space-y-3">
        {[...Array(3)].map((_, i) => <div key={i} className="h-24 shimmer rounded-xl" />)}
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {user && (
        <div className="p-3 border-b border-bg-border shrink-0">
          <Button size="sm" className="w-full" onClick={() => setShowCreate(true)}>
            <PlusIcon size={14} /> Create event here
          </Button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {events.length === 0 && (
          <div className="flex flex-col items-center justify-center h-32 gap-2">
            <CalendarIcon size={24} className="text-text-subtle" />
            <p className="text-sm text-text-muted">No upcoming events</p>
          </div>
        )}

        {events.map((event) => {
          const count = event.attendee_count ?? event._count?.attendees ?? 0;
          const isAttending = attending.has(event.id);
          const isFull = event.maxAttendees !== null && count >= (event.maxAttendees || 0);
          const hasStarted = new Date(event.startsAt) <= new Date();
          const category_colors: Record<string, string> = {
            general: "text-primary bg-primary/10 border-primary/20",
            music: "text-accent-pink bg-pink-500/10 border-pink-500/20",
            sports: "text-accent-green bg-emerald-500/10 border-emerald-500/20",
            food: "text-accent-amber bg-amber-500/10 border-amber-500/20",
            meetup: "text-accent-cyan bg-cyan-500/10 border-cyan-500/20",
          };

          return (
            <div key={event.id} className="p-4 rounded-xl bg-bg-elevated border border-bg-border hover:border-primary/30 transition-all">
              <div className="flex items-start justify-between gap-3 mb-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    {hasStarted && (
                      <span className="px-1.5 py-0.5 rounded text-xs font-bold bg-red-500/20 text-red-400 border border-red-500/30 animate-pulse">
                        LIVE
                      </span>
                    )}
                    <h3 className="font-semibold text-text truncate">{event.title}</h3>
                  </div>
                  {event.description && (
                    <p className="text-xs text-text-muted line-clamp-2">{event.description}</p>
                  )}
                </div>
                <span className={`shrink-0 px-2 py-0.5 rounded-full text-xs font-medium border capitalize ${category_colors[event.category] || category_colors.general}`}>
                  {event.category}
                </span>
              </div>

              <div className="flex items-center gap-3 text-xs text-text-muted mb-3">
                <div className="flex items-center gap-1">
                  <ClockIcon size={12} />
                  {hasStarted
                    ? `Ends ${formatDistanceToNow(new Date(event.endsAt), { addSuffix: true })}`
                    : format(new Date(event.startsAt), "MMM d, h:mm a")}
                </div>
                <div className="flex items-center gap-1">
                  <UsersIcon size={12} />
                  {count}{event.maxAttendees ? `/${event.maxAttendees}` : ""} going
                </div>
              </div>

              {user && (
                <Button
                  size="sm"
                  variant={isAttending ? "secondary" : "primary"}
                  className="w-full"
                  onClick={() => toggleAttend(event.id)}
                  disabled={!isAttending && isFull}
                >
                  {isAttending ? (
                    <><CheckIcon size={12} /> Going</>
                  ) : isFull ? "Event Full" : "Join Event"}
                </Button>
              )}
            </div>
          );
        })}
      </div>

      {showCreate && (
        <CreateEventModal
          lat={userLat}
          lng={userLng}
          placeId={placeId}
          onClose={() => setShowCreate(false)}
          onCreated={(event) => {
            setEvents((prev) => [event, ...prev]);
            setShowCreate(false);
            toast("Event created!", "success");
          }}
        />
      )}
    </div>
  );
}
