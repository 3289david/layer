"use client";
import { useState, useEffect, useCallback } from "react";
import { clsx } from "clsx";
import { useAuth } from "@/hooks/useAuth";
import { useSocket } from "@/hooks/useSocket";
import { toast } from "@/components/ui/Toast";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import {
  LocationIcon, FlameIcon, CameraIcon, CalendarIcon, CircleIcon,
  MessageIcon, UsersIcon, ClockIcon, CloseIcon, PlusIcon, NoteIcon,
  TimeIcon, ChevronRightIcon
} from "@/components/ui/Icons";
import PostFeed from "@/components/feed/PostFeed";
import CreatePostModal from "@/components/feed/CreatePostModal";
import ChatPanel from "@/components/chat/ChatPanel";
import EventsList from "@/components/events/EventsList";
import CirclesList from "@/components/circles/CirclesList";
import ArNotesList from "@/components/ar/ArNotesList";
import TimeLine from "@/components/time/TimeLine";
import { formatDistance } from "@/lib/geo";
import { formatDistanceToNow } from "date-fns";

interface Place {
  id: string;
  name: string;
  description?: string;
  lat: number;
  lng: number;
  type: string;
  address?: string;
  _count: { posts: number; visits: number; presences: number };
  presences: Array<{ user: { id: string; username: string; name: string; avatar?: string; status?: string } }>;
  events: Array<{ id: string; title: string; startsAt: string; endsAt: string; _count: { attendees: number } }>;
  circles: Array<{ id: string; name: string; expiresAt: string; _count: { members: number } }>;
}

const TABS = ["Live", "Posts", "Chat", "Events", "Circles", "AR", "Time"] as const;
type Tab = typeof TABS[number];

const TAB_ICONS: Record<Tab, React.ReactNode> = {
  Live: <FlameIcon size={14} />,
  Posts: <CameraIcon size={14} />,
  Chat: <MessageIcon size={14} />,
  Events: <CalendarIcon size={14} />,
  Circles: <CircleIcon size={14} />,
  AR: <NoteIcon size={14} />,
  Time: <TimeIcon size={14} />,
};

export default function PlacePanel({
  placeId,
  userLat,
  userLng,
  onClose,
}: {
  placeId: string;
  userLat: number;
  userLng: number;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const { emit, on } = useSocket();
  const [place, setPlace] = useState<Place | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>("Live");
  const [presence, setPresence] = useState<{ count: number; users: Array<{ userId: string; username: string; name: string; avatar?: string; status?: string }> }>({ count: 0, users: [] });
  const [showCreatePost, setShowCreatePost] = useState(false);

  const fetchPlace = useCallback(async () => {
    const res = await fetch(`/api/places/${placeId}`, {
      headers: user ? { Authorization: `Bearer ${localStorage.getItem("layer_token")}` } : {},
    });
    if (res.ok) {
      const { place } = await res.json();
      setPlace(place);
      setPresence({ count: place.presences.length, users: place.presences.map((p: any) => p.user) });
    }
    setLoading(false);
  }, [placeId, user]);

  useEffect(() => {
    fetchPlace();
  }, [fetchPlace]);

  useEffect(() => {
    if (!user || !place) return;
    emit("join:place", { placeId, lat: userLat, lng: userLng });

    const off1 = on("presence:update", (data: any) => {
      if (data.placeId === placeId) setPresence({ count: data.count, users: data.users });
    });

    return () => {
      off1();
      emit("leave:place", { placeId });
    };
  }, [user, place, placeId, userLat, userLng, emit, on]);

  if (loading) {
    return (
      <div className="flex flex-col h-full">
        <div className="p-4 border-b border-bg-border flex items-center justify-between">
          <div className="h-5 w-32 shimmer rounded" />
          <button onClick={onClose}><CloseIcon size={18} className="text-text-muted" /></button>
        </div>
        <div className="flex-1 p-4 space-y-3">
          {[...Array(5)].map((_, i) => <div key={i} className="h-16 shimmer rounded-xl" />)}
        </div>
      </div>
    );
  }

  if (!place) {
    return (
      <div className="flex flex-col h-full items-center justify-center gap-3">
        <LocationIcon size={32} className="text-text-subtle" />
        <p className="text-text-muted text-sm">Place not found</p>
        <Button variant="ghost" size="sm" onClick={onClose}>Close</Button>
      </div>
    );
  }

  const distance = formatDistance(
    Math.sqrt(Math.pow((place.lat - userLat) * 111000, 2) + Math.pow((place.lng - userLng) * 111000, 2))
  );

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-bg-border shrink-0">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h2 className="font-bold text-lg text-text truncate">{place.name}</h2>
              <span className="shrink-0 px-2 py-0.5 rounded-full text-xs font-medium bg-primary/20 text-primary-light capitalize">
                {place.type}
              </span>
            </div>
            {place.address && (
              <p className="text-xs text-text-muted truncate">{place.address}</p>
            )}
            <div className="flex items-center gap-3 mt-2">
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-accent-green animate-pulse" />
                <span className="text-xs text-accent-green font-semibold">{presence.count} here now</span>
              </div>
              <span className="text-xs text-text-muted">{place._count.posts} posts</span>
              <span className="text-xs text-text-muted">{distance} away</span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-bg-elevated text-text-muted hover:text-text transition-colors shrink-0"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        {/* Active users */}
        {presence.users.length > 0 && (
          <div className="flex items-center gap-2 mt-3">
            <div className="flex -space-x-2">
              {presence.users.slice(0, 6).map((u) => (
                <Avatar key={u.userId} src={u.avatar} name={u.name} size="xs" className="ring-2 ring-bg" />
              ))}
            </div>
            {presence.count > 6 && (
              <span className="text-xs text-text-muted">+{presence.count - 6} more</span>
            )}
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex overflow-x-auto scrollbar-hide border-b border-bg-border shrink-0">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={clsx(
              "flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium whitespace-nowrap transition-colors border-b-2",
              tab === t
                ? "text-primary border-primary"
                : "text-text-muted border-transparent hover:text-text"
            )}
          >
            {TAB_ICONS[t]}
            {t}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {tab === "Live" && (
          <div className="h-full overflow-y-auto p-4 space-y-4">
            {/* Quick actions */}
            {user && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setShowCreatePost(true)}
                  className="flex items-center gap-2 p-3 rounded-xl bg-bg-elevated border border-bg-border hover:border-primary/40 transition-all text-sm font-medium text-text"
                >
                  <CameraIcon size={16} className="text-primary" />
                  Share moment
                </button>
                <button
                  onClick={() => setTab("Chat")}
                  className="flex items-center gap-2 p-3 rounded-xl bg-bg-elevated border border-bg-border hover:border-primary/40 transition-all text-sm font-medium text-text"
                >
                  <MessageIcon size={16} className="text-accent-cyan" />
                  Open chat
                </button>
              </div>
            )}

            {/* Live users */}
            {presence.users.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-2">Here right now</h3>
                <div className="space-y-2">
                  {presence.users.slice(0, 8).map((u) => (
                    <div key={u.userId} className="flex items-center gap-3 p-2 rounded-xl bg-bg-elevated">
                      <Avatar src={u.avatar} name={u.name} size="sm" online />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-text truncate">{u.name}</p>
                        {u.status && <p className="text-xs text-text-muted truncate">{u.status}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Upcoming events preview */}
            {place.events.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-semibold text-text-muted uppercase tracking-wider">Upcoming</h3>
                  <button onClick={() => setTab("Events")} className="text-xs text-primary flex items-center gap-1">
                    See all <ChevronRightIcon size={12} />
                  </button>
                </div>
                <div className="space-y-2">
                  {place.events.slice(0, 2).map((e) => (
                    <div key={e.id} className="p-3 rounded-xl bg-bg-elevated border border-bg-border">
                      <p className="text-sm font-medium text-text">{e.title}</p>
                      <p className="text-xs text-text-muted mt-0.5">
                        {new Date(e.startsAt).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Stats */}
            <div className="grid grid-cols-3 gap-2">
              <div className="p-3 rounded-xl bg-bg-elevated text-center">
                <p className="text-xl font-bold text-text">{presence.count}</p>
                <p className="text-xs text-text-muted mt-0.5">Here now</p>
              </div>
              <div className="p-3 rounded-xl bg-bg-elevated text-center">
                <p className="text-xl font-bold text-text">{place._count.posts}</p>
                <p className="text-xs text-text-muted mt-0.5">Posts</p>
              </div>
              <div className="p-3 rounded-xl bg-bg-elevated text-center">
                <p className="text-xl font-bold text-text">{place._count.visits}</p>
                <p className="text-xs text-text-muted mt-0.5">Visits</p>
              </div>
            </div>
          </div>
        )}

        {tab === "Posts" && (
          <div className="h-full flex flex-col">
            {user && (
              <div className="p-3 border-b border-bg-border shrink-0">
                <Button size="sm" className="w-full" onClick={() => setShowCreatePost(true)}>
                  <PlusIcon size={14} /> Share a moment here
                </Button>
              </div>
            )}
            <div className="flex-1 overflow-y-auto">
              <PostFeed placeId={placeId} userLat={userLat} userLng={userLng} />
            </div>
          </div>
        )}

        {tab === "Chat" && (
          <ChatPanel placeId={placeId} />
        )}

        {tab === "Events" && (
          <EventsList placeId={placeId} userLat={userLat} userLng={userLng} />
        )}

        {tab === "Circles" && (
          <CirclesList placeId={placeId} />
        )}

        {tab === "AR" && (
          <ArNotesList placeId={placeId} userLat={userLat} userLng={userLng} />
        )}

        {tab === "Time" && (
          <TimeLine placeId={placeId} />
        )}
      </div>

      {showCreatePost && (
        <CreatePostModal
          lat={place.lat}
          lng={place.lng}
          placeId={placeId}
          placeName={place.name}
          onClose={() => setShowCreatePost(false)}
          onCreated={() => {
            setShowCreatePost(false);
            toast("Moment shared!", "success");
          }}
        />
      )}
    </div>
  );
}
