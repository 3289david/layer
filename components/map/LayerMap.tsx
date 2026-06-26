"use client";
import { useRef, useEffect, useState, useCallback } from "react";
import mapboxgl from "mapbox-gl";
import { formatDistance } from "@/lib/geo";
import { LocationIcon, FlameIcon, CameraIcon, CalendarIcon, CircleIcon, NoteIcon } from "@/components/ui/Icons";

if (typeof window !== "undefined") {
  mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || "";
}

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
  user: { username: string; name: string; avatar?: string };
  createdAt: string;
}

interface Event {
  id: string;
  title: string;
  lat: number;
  lng: number;
  startsAt: string;
  attendee_count: number;
}

interface LayerMapProps {
  lat: number;
  lng: number;
  places?: Place[];
  posts?: Post[];
  events?: Event[];
  onPlaceClick?: (place: Place) => void;
  onPostClick?: (post: Post) => void;
  onMapClick?: (lat: number, lng: number) => void;
  className?: string;
}

const PLACE_TYPE_COLORS: Record<string, string> = {
  cafe: "#f59e0b",
  school: "#06b6d4",
  park: "#10b981",
  restaurant: "#ef4444",
  mall: "#8b5cf6",
  hospital: "#ec4899",
  gym: "#f97316",
  general: "#7c3aed",
};

export default function LayerMap({
  lat,
  lng,
  places = [],
  posts = [],
  events = [],
  onPlaceClick,
  onPostClick,
  onMapClick,
  className,
}: LayerMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<mapboxgl.Marker[]>([]);
  const userMarkerRef = useRef<mapboxgl.Marker | null>(null);
  const accuracyCircleRef = useRef<string | null>(null);

  const clearMarkers = useCallback(() => {
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];
  }, []);

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;
    if (!process.env.NEXT_PUBLIC_MAPBOX_TOKEN) return;

    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: "mapbox://styles/mapbox/dark-v11",
      center: [lng, lat],
      zoom: 15,
      pitch: 30,
      antialias: true,
    });

    mapRef.current = map;

    map.on("load", () => {
      // Add accuracy circle source
      map.addSource("accuracy", {
        type: "geojson",
        data: { type: "Feature", geometry: { type: "Point", coordinates: [lng, lat] }, properties: {} },
      });

      map.addLayer({
        id: "accuracy-fill",
        type: "circle",
        source: "accuracy",
        paint: {
          "circle-color": "rgba(124, 58, 237, 0.08)",
          "circle-stroke-color": "rgba(124, 58, 237, 0.4)",
          "circle-stroke-width": 1.5,
          "circle-radius": 60,
          "circle-radius-transition": { duration: 1000 },
        },
      });
    });

    if (onMapClick) {
      map.on("click", (e) => {
        if ((e.originalEvent.target as HTMLElement).closest(".mapboxgl-marker")) return;
        onMapClick(e.lngLat.lat, e.lngLat.lng);
      });
    }

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Update user marker
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (userMarkerRef.current) userMarkerRef.current.remove();

    const el = document.createElement("div");
    el.innerHTML = `
      <div style="position:relative;width:20px;height:20px;">
        <div style="position:absolute;inset:0;border-radius:50%;background:rgba(124,58,237,0.4);animation:ping 2s cubic-bezier(0,0,0.2,1) infinite;"></div>
        <div style="position:absolute;inset:2px;border-radius:50%;background:#7c3aed;border:2.5px solid white;box-shadow:0 0 12px rgba(124,58,237,0.8);"></div>
      </div>
    `;

    const style = document.createElement("style");
    style.textContent = `@keyframes ping{75%,100%{transform:scale(2);opacity:0}}`;
    el.appendChild(style);

    const marker = new mapboxgl.Marker({ element: el, anchor: "center" })
      .setLngLat([lng, lat])
      .addTo(map);

    userMarkerRef.current = marker;

    map.flyTo({ center: [lng, lat], zoom: 15, duration: 1000 });
  }, [lat, lng]);

  // Render place markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    clearMarkers();

    places.forEach((place) => {
      const color = PLACE_TYPE_COLORS[place.type] || "#7c3aed";
      const isHot = place.presence_count > 5;

      const el = document.createElement("div");
      el.className = "layer-marker";
      el.innerHTML = `
        <div style="position:relative;cursor:pointer;">
          ${isHot ? `<div style="position:absolute;inset:-4px;border-radius:50%;background:${color}22;animation:ping 2s infinite;"></div>` : ""}
          <div style="
            background:${color};
            border:2px solid rgba(255,255,255,0.3);
            border-radius:50%;
            width:${isHot ? 36 : 28}px;
            height:${isHot ? 36 : 28}px;
            display:flex;
            align-items:center;
            justify-content:center;
            box-shadow:0 4px 16px ${color}66;
            transition:transform 0.2s ease;
          ">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
              <circle cx="12" cy="10" r="3"/>
            </svg>
          </div>
          ${place.presence_count > 0 ? `
            <div style="
              position:absolute;
              top:-6px;right:-6px;
              background:#ef4444;
              color:white;
              font-size:9px;
              font-weight:700;
              border-radius:9999px;
              min-width:16px;
              height:16px;
              display:flex;align-items:center;justify-content:center;
              padding:0 3px;
              border:1.5px solid rgba(255,255,255,0.3);
              line-height:1;
            ">${place.presence_count}</div>
          ` : ""}
        </div>
      `;

      el.addEventListener("click", () => onPlaceClick?.(place));

      const marker = new mapboxgl.Marker({ element: el, anchor: "center" })
        .setLngLat([place.lng, place.lat])
        .addTo(map);

      markersRef.current.push(marker);
    });

    // Render post markers
    posts.slice(0, 20).forEach((post) => {
      if (!post.imageUrl) return;

      const el = document.createElement("div");
      el.className = "layer-marker";
      el.innerHTML = `
        <div style="
          width:44px;height:44px;border-radius:12px;overflow:hidden;
          border:2px solid rgba(255,255,255,0.3);
          box-shadow:0 4px 16px rgba(0,0,0,0.5);
          cursor:pointer;
        ">
          <img src="${post.imageUrl}" style="width:100%;height:100%;object-fit:cover;" />
        </div>
      `;

      el.addEventListener("click", () => onPostClick?.(post));

      const marker = new mapboxgl.Marker({ element: el, anchor: "center" })
        .setLngLat([post.lng, post.lat])
        .addTo(map);

      markersRef.current.push(marker);
    });

    // Render event markers
    events.forEach((event) => {
      const el = document.createElement("div");
      el.className = "layer-marker";
      el.innerHTML = `
        <div style="
          background:linear-gradient(135deg,#7c3aed,#06b6d4);
          border:2px solid rgba(255,255,255,0.3);
          border-radius:10px;
          padding:4px 8px;
          display:flex;align-items:center;gap:4px;
          box-shadow:0 4px 16px rgba(124,58,237,0.5);
          cursor:pointer;
          white-space:nowrap;
        ">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5">
            <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
          </svg>
          <span style="color:white;font-size:10px;font-weight:600;font-family:Inter,sans-serif;">
            ${event.title.slice(0, 20)}${event.title.length > 20 ? "…" : ""}
          </span>
        </div>
      `;

      const marker = new mapboxgl.Marker({ element: el, anchor: "center" })
        .setLngLat([event.lng, event.lat])
        .addTo(map);

      markersRef.current.push(marker);
    });
  }, [places, posts, events, clearMarkers, onPlaceClick, onPostClick]);

  return (
    <div ref={mapContainerRef} className={className || "w-full h-full"}>
      {!process.env.NEXT_PUBLIC_MAPBOX_TOKEN && (
        <div className="w-full h-full flex items-center justify-center bg-bg-surface">
          <div className="text-center space-y-2">
            <LocationIcon size={32} className="text-text-subtle mx-auto" />
            <p className="text-text-muted text-sm">Add NEXT_PUBLIC_MAPBOX_TOKEN to .env to enable the map</p>
          </div>
        </div>
      )}
    </div>
  );
}
