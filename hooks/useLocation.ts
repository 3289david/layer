"use client";
import { useState, useEffect, useCallback } from "react";

export interface GeoLocation {
  lat: number;
  lng: number;
  accuracy: number;
}

export function useLocation() {
  const [location, setLocation] = useState<GeoLocation | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const request = useCallback(() => {
    if (!navigator.geolocation) {
      setError("Geolocation not supported");
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy });
        setError(null);
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  }, []);

  useEffect(() => {
    request();
    const id = navigator.geolocation?.watchPosition(
      (pos) => {
        setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy });
        setError(null);
        setLoading(false);
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 10000 }
    );
    return () => { if (id !== undefined) navigator.geolocation?.clearWatch(id); };
  }, [request]);

  return { location, error, loading, retry: request };
}
