"use client";
import { useState, useEffect, useCallback } from "react";
import dynamic from "next/dynamic";
import { useAuth } from "@/hooks/useAuth";
import { useLocation } from "@/hooks/useLocation";
import { useSocket } from "@/hooks/useSocket";
import { ToastProvider, toast } from "@/components/ui/Toast";
import BottomNav from "@/components/layout/BottomNav";
import SidePanel from "@/components/layout/SidePanel";
import PlacePanel from "@/components/place/PlacePanel";
import CreatePlaceModal from "@/components/place/CreatePlaceModal";
import Button from "@/components/ui/Button";
import Avatar from "@/components/ui/Avatar";
import {
  LayersIcon, LocationIcon, SearchIcon, PlusIcon, CompassIcon,
  UsersIcon, MenuIcon, LogOutIcon, UserIcon, CrownIcon, SparkleIcon,
  NavigationIcon, FlameIcon
} from "@/components/ui/Icons";
import { getStoredToken } from "@/hooks/useAuth";
import { formatDistance } from "@/lib/geo";
import ExplorePanel from "@/components/explore/ExplorePanel";
import ProfilePanel from "@/components/profile/ProfilePanel";
import InstallPrompt from "@/components/pwa/InstallPrompt";

const LayerMap = dynamic(() => import("@/components/map/LayerMap"), { ssr: false });
const ArCamera = dynamic(() => import("@/components/ar/ArCamera"), { ssr: false });

interface Place {
  id: string;
  name: string;
  lat: number;
  lng: number;
  type: string;
  distance: number;
  post_count: number;
  presence_count: number;
  event_count: number;
}

interface Post {
  id: string;
  content?: string;
  imageUrl?: string;
  lat: number;
  lng: number;
  createdAt: string;
  user: { username: string; name: string; avatar?: string };
}

interface MapEvent {
  id: string;
  title: string;
  lat: number;
  lng: number;
  startsAt: string;
  attendee_count: number;
}

type ActiveTab = "map" | "explore" | "create" | "alerts" | "profile";

export default function HomePage() {
  const { user, loading: authLoading, logout } = useAuth();
  const { location, error: locationError, loading: locationLoading } = useLocation();
  const { emit } = useSocket();

  const [activeTab, setActiveTab] = useState<ActiveTab>("map");
  const [places, setPlaces] = useState<Place[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [mapEvents, setMapEvents] = useState<MapEvent[]>([]);
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);
  const [showPlacePanel, setShowPlacePanel] = useState(false);
  const [showCreatePlace, setShowCreatePlace] = useState(false);
  const [clickedLat, setClickedLat] = useState<number | null>(null);
  const [clickedLng, setClickedLng] = useState<number | null>(null);
  const [showArCamera, setShowArCamera] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [nearbyCount, setNearbyCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");

  const fetchNearby = useCallback(async () => {
    if (!location) return;
    const { lat, lng } = location;

    const [placesRes, postsRes, eventsRes] = await Promise.all([
      fetch(`/api/places?lat=${lat}&lng=${lng}&radius=1000`),
      fetch(`/api/posts?lat=${lat}&lng=${lng}&radius=500`),
      fetch(`/api/events?lat=${lat}&lng=${lng}&radius=2000`),
    ]);

    if (placesRes.ok) {
      const { places } = await placesRes.json();
      setPlaces(places || []);
    }
    if (postsRes.ok) {
      const { posts } = await postsRes.json();
      setPosts(posts || []);
    }
    if (eventsRes.ok) {
      const { events } = await eventsRes.json();
      setMapEvents(events || []);
    }

    // Update user location
    if (user) {
      const token = getStoredToken();
      if (token) {
        emit("update:status", { status: user.status, lat, lng });
      }
    }
  }, [location, user, emit]);

  useEffect(() => {
    if (location) {
      fetchNearby();
      const interval = setInterval(fetchNearby, 30000);
      return () => clearInterval(interval);
    }
  }, [location, fetchNearby]);

  // Fetch nearby user count
  useEffect(() => {
    if (!location || !user) return;
    const { lat, lng } = location;
    fetch(`/api/users/nearby?lat=${lat}&lng=${lng}&radius=200`, {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
      .then((r) => r.json())
      .then(({ users }) => setNearbyCount((users || []).length))
      .catch(() => {});
  }, [location, user]);

  const handlePlaceClick = (place: Place) => {
    setSelectedPlace(place);
    setShowPlacePanel(true);
  };

  const handleMapClick = (lat: number, lng: number) => {
    if (!user) return;
    setClickedLat(lat);
    setClickedLng(lng);
    setShowCreatePlace(true);
  };

  const handleTabChange = (tab: ActiveTab) => {
    if (tab === "create") {
      if (!user) { toast("Sign in to create", "error"); return; }
      if (location) {
        setClickedLat(location.lat);
        setClickedLng(location.lng);
        setShowCreatePlace(true);
      }
      return;
    }
    setActiveTab(tab);
    setShowPlacePanel(false);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-primary/20 border border-primary/30 flex items-center justify-center shadow-glow animate-pulse">
            <LayersIcon size={32} className="text-primary" />
          </div>
          <div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <>
      <ToastProvider />
      <div className="fixed inset-0 bg-bg">
        {/* MAP */}
        {activeTab === "map" && (
          <div className="absolute inset-0">
            {locationLoading && (
              <div className="absolute inset-0 flex items-center justify-center bg-bg z-10">
                <div className="flex flex-col items-center gap-4">
                  <NavigationIcon size={32} className="text-primary animate-pulse" />
                  <p className="text-sm text-text-muted">Getting your location...</p>
                </div>
              </div>
            )}
            {locationError && (
              <div className="absolute inset-0 flex items-center justify-center bg-bg z-10">
                <div className="flex flex-col items-center gap-3 p-8 text-center">
                  <LocationIcon size={40} className="text-text-subtle" />
                  <p className="text-text font-semibold">Location Required</p>
                  <p className="text-sm text-text-muted">{locationError}</p>
                  <p className="text-xs text-text-subtle">Please allow location access to use Layer</p>
                </div>
              </div>
            )}
            {location && (
              <LayerMap
                lat={location.lat}
                lng={location.lng}
                places={places}
                posts={posts}
                events={mapEvents}
                onPlaceClick={handlePlaceClick}
                onMapClick={handleMapClick}
                className="w-full h-full"
              />
            )}
          </div>
        )}

        {/* EXPLORE */}
        {activeTab === "explore" && (
          <div className="absolute inset-0 overflow-y-auto pb-16">
            <ExplorePanel userLat={location?.lat || 0} userLng={location?.lng || 0} />
          </div>
        )}

        {/* PROFILE */}
        {activeTab === "profile" && (
          <div className="absolute inset-0 overflow-y-auto pb-16">
            {user ? (
              <ProfilePanel username={user.username} isSelf />
            ) : (
              <div className="flex flex-col items-center justify-center h-full gap-6 p-8">
                <div className="w-20 h-20 rounded-2xl bg-primary/20 border border-primary/30 flex items-center justify-center shadow-glow">
                  <UserIcon size={40} className="text-primary" />
                </div>
                <div className="text-center">
                  <h2 className="text-xl font-bold text-text mb-2">Join Layer</h2>
                  <p className="text-text-muted text-sm">Sign in to track your adventures, collect badges, and connect with people nearby.</p>
                </div>
                <div className="flex gap-3 w-full max-w-xs">
                  <a href="/login" className="flex-1">
                    <Button variant="secondary" className="w-full">Sign in</Button>
                  </a>
                  <a href="/register" className="flex-1">
                    <Button className="w-full">Join now</Button>
                  </a>
                </div>
              </div>
            )}
          </div>
        )}

        {/* MAP OVERLAY — top bar */}
        {activeTab === "map" && (
          <div className="absolute top-0 inset-x-0 z-20 pointer-events-none">
            <div className="flex items-center gap-2 p-4 pointer-events-auto">
              {/* Logo */}
              <div className="flex items-center gap-2 glass rounded-xl px-3 py-2 shadow-glow-sm">
                <LayersIcon size={18} className="text-primary" />
                <span className="text-sm font-bold text-gradient">Layer</span>
              </div>

              {/* Search bar */}
              <div className="flex-1 glass rounded-xl overflow-hidden">
                <div className="flex items-center gap-2 px-3 py-2">
                  <SearchIcon size={14} className="text-text-muted shrink-0" />
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search places..."
                    className="flex-1 bg-transparent text-sm text-text placeholder:text-text-subtle focus:outline-none"
                  />
                </div>
              </div>

              {/* User button */}
              {user ? (
                <div className="relative">
                  <button
                    onClick={() => setShowUserMenu((v) => !v)}
                    className="glass rounded-xl p-1.5 shadow-glow-sm"
                  >
                    <Avatar src={user.avatar} name={user.name} size="sm" online />
                  </button>

                  {showUserMenu && (
                    <div className="absolute right-0 top-full mt-2 w-48 glass rounded-xl shadow-xl border border-bg-border overflow-hidden animate-scale-in z-50">
                      <div className="p-3 border-b border-bg-border">
                        <p className="text-sm font-semibold text-text">{user.name}</p>
                        <p className="text-xs text-text-muted">@{user.username}</p>
                      </div>
                      <div className="p-1">
                        <button
                          onClick={() => { setActiveTab("profile"); setShowUserMenu(false); }}
                          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-bg-elevated text-sm text-text transition-colors"
                        >
                          <UserIcon size={14} className="text-text-muted" /> My Profile
                        </button>
                        <a
                          href="/premium"
                          className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-bg-elevated text-sm text-text transition-colors"
                          onClick={() => setShowUserMenu(false)}
                        >
                          <CrownIcon size={14} className="text-accent-amber" /> Go Premium
                        </a>
                        <button
                          onClick={async () => { await logout(); setShowUserMenu(false); }}
                          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-bg-elevated text-sm text-red-400 transition-colors"
                        >
                          <LogOutIcon size={14} /> Sign Out
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <a href="/login">
                  <Button size="sm" className="whitespace-nowrap shadow-glow-sm">Sign in</Button>
                </a>
              )}
            </div>
          </div>
        )}

        {/* MAP OVERLAY — stats chips */}
        {activeTab === "map" && location && (
          <div className="absolute top-20 left-4 z-20 flex flex-col gap-2">
            <div className="glass rounded-xl px-3 py-2 flex items-center gap-2 text-xs">
              <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              <span className="text-text font-medium">{places.reduce((s, p) => s + p.presence_count, 0)} active now</span>
            </div>
            {nearbyCount > 0 && (
              <div className="glass rounded-xl px-3 py-2 flex items-center gap-2 text-xs">
                <UsersIcon size={12} className="text-accent-cyan" />
                <span className="text-text font-medium">{nearbyCount} people within 200m</span>
              </div>
            )}
            <div className="glass rounded-xl px-3 py-2 flex items-center gap-2 text-xs">
              <FlameIcon size={12} className="text-accent-amber" />
              <span className="text-text font-medium">{mapEvents.length} events nearby</span>
            </div>
          </div>
        )}

        {/* MAP OVERLAY — AR button */}
        {activeTab === "map" && location && (
          <button
            onClick={() => setShowArCamera(true)}
            className="absolute bottom-20 right-4 z-20 glass rounded-2xl p-3 shadow-glow-sm hover:shadow-glow transition-all"
          >
            <div className="flex flex-col items-center gap-1">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" className="text-primary">
                <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z" /><circle cx="12" cy="12" r="3" /><path d="M22 2L2 22" strokeOpacity={0.3} />
              </svg>
              <span className="text-[9px] text-text-muted font-medium">AR</span>
            </div>
          </button>
        )}

        {/* MAP OVERLAY — recenter button */}
        {activeTab === "map" && location && (
          <button
            onClick={() => {}}
            className="absolute bottom-20 right-16 z-20 glass rounded-2xl p-3 shadow-glow-sm"
          >
            <CompassIcon size={20} className="text-text-muted" />
          </button>
        )}

        {/* BOTTOM NAV */}
        <BottomNav active={activeTab} onChange={handleTabChange as any} />

        {/* PLACE SIDE PANEL */}
        <SidePanel open={showPlacePanel} onClose={() => setShowPlacePanel(false)}>
          {selectedPlace && location && (
            <PlacePanel
              placeId={selectedPlace.id}
              userLat={location.lat}
              userLng={location.lng}
              onClose={() => setShowPlacePanel(false)}
            />
          )}
        </SidePanel>

        {/* CREATE PLACE MODAL */}
        {showCreatePlace && clickedLat !== null && clickedLng !== null && (
          <CreatePlaceModal
            lat={clickedLat}
            lng={clickedLng}
            onClose={() => setShowCreatePlace(false)}
            onCreated={(place) => {
              setPlaces((prev) => [place, ...prev]);
              setShowCreatePlace(false);
              toast("Place created!", "success");
              handlePlaceClick(place);
            }}
          />
        )}

        {/* AR CAMERA */}
        {showArCamera && location && (
          <ArCamera
            userLat={location.lat}
            userLng={location.lng}
            onClose={() => setShowArCamera(false)}
          />
        )}

        {/* PWA Install prompt */}
        <InstallPrompt />
      </div>
    </>
  );
}
