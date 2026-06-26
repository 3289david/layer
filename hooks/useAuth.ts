"use client";
import { useState, useEffect, useCallback } from "react";

export interface User {
  id: string;
  email: string;
  username: string;
  name: string;
  avatar: string | null;
  bio: string | null;
  interests: string[];
  socialMode: string;
  status: string | null;
  lastLat: number | null;
  lastLng: number | null;
  createdAt: string;
  _count: {
    posts: number;
    visits: number;
    followers: number;
    following: number;
    userBadges: number;
  };
}

let _user: User | null = null;
let _token: string | null = null;
const listeners = new Set<() => void>();

function notify() { listeners.forEach((fn) => fn()); }

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return _token || localStorage.getItem("layer_token");
}

export function setAuth(user: User, token: string) {
  _user = user;
  _token = token;
  localStorage.setItem("layer_token", token);
  notify();
}

export function clearAuth() {
  _user = null;
  _token = null;
  localStorage.removeItem("layer_token");
  notify();
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(_user);
  const [loading, setLoading] = useState(!_user);

  useEffect(() => {
    const update = () => setUser(_user);
    listeners.add(update);
    return () => { listeners.delete(update); };
  }, []);

  const fetchMe = useCallback(async () => {
    const token = getStoredToken();
    if (!token) { setLoading(false); return; }
    try {
      const res = await fetch("/api/auth/me", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const { user } = await res.json();
        _user = user;
        _token = token;
        notify();
      } else {
        clearAuth();
      }
    } catch {
      clearAuth();
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!_user) fetchMe();
    else setLoading(false);
  }, [fetchMe]);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    clearAuth();
  }, []);

  return { user, loading, logout, refetch: fetchMe };
}
