"use client";
import { useState, useEffect, useCallback } from "react";
import { SearchIcon, LocationIcon, FlameIcon, CalendarIcon, UsersIcon } from "@/components/ui/Icons";
import Avatar from "@/components/ui/Avatar";
import { formatDistanceToNow } from "date-fns";
import { useAuth } from "@/hooks/useAuth";
import { getStoredToken } from "@/hooks/useAuth";
import { clsx } from "clsx";

interface NearbyUser {
  id: string;
  username: string;
  name: string;
  avatar?: string;
  status?: string;
  distance: number;
  commonInterests: string[];
}

interface NearbyPlace {
  id: string;
  name: string;
  type: string;
  distance: number;
  presence_count: number;
  post_count: number;
  event_count: number;
}

interface NearbyEvent {
  id: string;
  title: string;
  category: string;
  startsAt: string;
  distance: number;
  attendee_count: number;
}

const TABS = ["Places", "People", "Events"] as const;

export default function ExplorePanel({ userLat, userLng }: { userLat: number; userLng: number }) {
  const { user } = useAuth();
  const [tab, setTab] = useState<typeof TABS[number]>("Places");
  const [places, setPlaces] = useState<NearbyPlace[]>([]);
  const [people, setPeople] = useState<NearbyUser[]>([]);
  const [events, setEvents] = useState<NearbyEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const fetchData = useCallback(async () => {
    if (!userLat || !userLng) return;
    setLoading(true);

    const [placesRes, eventsRes] = await Promise.all([
      fetch(`/api/places?lat=${userLat}&lng=${userLng}&radius=5000`),
      fetch(`/api/events?lat=${userLat}&lng=${userLng}&radius=10000`),
    ]);

    if (placesRes.ok) { const d = await placesRes.json(); setPlaces(d.places || []); }
    if (eventsRes.ok) { const d = await eventsRes.json(); setEvents(d.events || []); }

    if (user) {
      const token = getStoredToken();
      const peopleRes = await fetch(`/api/users/nearby?lat=${userLat}&lng=${userLng}&radius=500`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (peopleRes.ok) { const d = await peopleRes.json(); setPeople(d.users || []); }
    }

    setLoading(false);
  }, [userLat, userLng, user]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const filteredPlaces = places.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()));
  const filteredEvents = events.filter((e) => e.title.toLowerCase().includes(search.toLowerCase()));
  const filteredPeople = people.filter((p) => (p.name + p.username).toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="min-h-screen bg-bg pt-safe">
      <div className="px-4 pt-14 pb-4">
        <h1 className="text-2xl font-bold text-text mb-1">Explore</h1>
        <p className="text-sm text-text-muted mb-4">What's nearby right now</p>

        {/* Search */}
        <div className="flex items-center gap-2 bg-bg-elevated border border-bg-border rounded-xl px-4 py-3 mb-4 focus-within:border-primary/50 transition-all">
          <SearchIcon size={16} className="text-text-muted shrink-0" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search places, people, events..."
            className="flex-1 bg-transparent text-sm text-text placeholder:text-text-subtle focus:outline-none"
          />
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-bg-elevated rounded-xl p-1 mb-4">
          {TABS.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={clsx(
                "flex-1 py-2 rounded-lg text-sm font-medium transition-all",
                tab === t ? "bg-primary text-white shadow-glow-sm" : "text-text-muted hover:text-text"
              )}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 pb-24">
        {loading ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => <div key={i} className="h-20 shimmer rounded-xl" />)}
          </div>
        ) : (
          <>
            {tab === "Places" && (
              <div className="space-y-3">
                {filteredPlaces.length === 0 && (
                  <div className="text-center py-12 text-text-muted text-sm">No places found nearby</div>
                )}
                {filteredPlaces.map((place) => (
                  <a
                    key={place.id}
                    href={`/place/${place.id}`}
                    className="flex items-center gap-4 p-4 rounded-xl bg-bg-elevated border border-bg-border hover:border-primary/30 transition-all block"
                  >
                    <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center shrink-0">
                      <LocationIcon size={20} className="text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-text truncate">{place.name}</p>
                      <p className="text-xs text-text-muted capitalize">{place.type} · {place.distance < 1000 ? `${place.distance}m` : `${(place.distance / 1000).toFixed(1)}km`}</p>
                      <div className="flex items-center gap-3 mt-1">
                        {place.presence_count > 0 && (
                          <span className="text-xs text-accent-green flex items-center gap-1">
                            <div className="w-1.5 h-1.5 rounded-full bg-accent-green" />
                            {place.presence_count} here
                          </span>
                        )}
                        <span className="text-xs text-text-subtle">{place.post_count} posts</span>
                        {place.event_count > 0 && (
                          <span className="text-xs text-primary">{place.event_count} events</span>
                        )}
                      </div>
                    </div>
                  </a>
                ))}
              </div>
            )}

            {tab === "People" && (
              <div className="space-y-3">
                {!user && (
                  <div className="text-center py-6">
                    <p className="text-text-muted text-sm mb-3">Sign in to see nearby people</p>
                    <a href="/login" className="text-primary text-sm hover:underline">Sign in</a>
                  </div>
                )}
                {user && filteredPeople.length === 0 && (
                  <div className="text-center py-12 text-text-muted text-sm">No one visible nearby</div>
                )}
                {filteredPeople.map((person) => (
                  <a
                    key={person.id}
                    href={`/profile/${person.username}`}
                    className="flex items-center gap-4 p-4 rounded-xl bg-bg-elevated border border-bg-border hover:border-primary/30 transition-all block"
                  >
                    <Avatar src={person.avatar} name={person.name} size="md" online />
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-text">{person.name}</p>
                      <p className="text-xs text-text-muted">@{person.username} · {person.distance}m away</p>
                      {person.status && <p className="text-xs text-text-subtle mt-0.5">{person.status}</p>}
                      {person.commonInterests.length > 0 && (
                        <div className="flex gap-1 mt-1 flex-wrap">
                          {person.commonInterests.slice(0, 3).map((i) => (
                            <span key={i} className="px-1.5 py-0.5 rounded-full text-[10px] bg-primary/20 text-primary border border-primary/30">{i}</span>
                          ))}
                        </div>
                      )}
                    </div>
                  </a>
                ))}
              </div>
            )}

            {tab === "Events" && (
              <div className="space-y-3">
                {filteredEvents.length === 0 && (
                  <div className="text-center py-12 text-text-muted text-sm">No events nearby</div>
                )}
                {filteredEvents.map((event) => {
                  const hasStarted = new Date(event.startsAt) <= new Date();
                  return (
                    <div key={event.id} className="p-4 rounded-xl bg-bg-elevated border border-bg-border">
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <p className="font-semibold text-text leading-tight">{event.title}</p>
                        {hasStarted && (
                          <span className="shrink-0 px-1.5 py-0.5 rounded text-xs font-bold bg-red-500/20 text-red-400 border border-red-500/30 animate-pulse">LIVE</span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 text-xs text-text-muted">
                        <span>{hasStarted ? "Happening now" : formatDistanceToNow(new Date(event.startsAt), { addSuffix: true })}</span>
                        <span>{event.attendee_count} going</span>
                        <span>{event.distance < 1000 ? `${event.distance}m` : `${(event.distance / 1000).toFixed(1)}km`}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
