"use client";
import { useState, useEffect } from "react";
import { CircleIcon, UsersIcon, ClockIcon, PlusIcon, MessageIcon } from "@/components/ui/Icons";
import Button from "@/components/ui/Button";
import { useAuth } from "@/hooks/useAuth";
import { getStoredToken } from "@/hooks/useAuth";
import { toast } from "@/components/ui/Toast";
import { formatDistanceToNow } from "date-fns";
import Modal from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import ChatPanel from "@/components/chat/ChatPanel";

interface Circle {
  id: string;
  name: string;
  expiresAt: string;
  createdAt: string;
  _count: { members: number; messages: number };
  members: Array<{ user: { id: string; username: string; name: string; avatar?: string } }>;
}

export default function CirclesList({ placeId }: { placeId: string }) {
  const { user } = useAuth();
  const [circles, setCircles] = useState<Circle[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);
  const [joined, setJoined] = useState<Set<string>>(new Set());
  const [openCircle, setOpenCircle] = useState<Circle | null>(null);

  useEffect(() => {
    fetch(`/api/circles?placeId=${placeId}`)
      .then((r) => r.json())
      .then(({ circles }) => { setCircles(circles || []); setLoading(false); })
      .catch(() => setLoading(false));
  }, [placeId]);

  const createCircle = async () => {
    if (!newName.trim()) { toast("Enter a circle name", "error"); return; }
    setCreating(true);

    const res = await fetch("/api/circles", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${getStoredToken()}` },
      body: JSON.stringify({ name: newName.trim(), placeId }),
    });

    if (res.ok) {
      const { circle } = await res.json();
      setCircles((prev) => [circle, ...prev]);
      setJoined((prev) => new Set([...prev, circle.id]));
      setShowCreate(false);
      setNewName("");
      toast("Circle created! Expires in 24 hours", "success");
    } else {
      toast("Failed to create circle", "error");
    }
    setCreating(false);
  };

  const joinCircle = async (circleId: string) => {
    const token = getStoredToken();
    if (!token) { toast("Sign in to join circles", "error"); return; }

    const res = await fetch(`/api/circles/${circleId}/join`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });

    if (res.ok) {
      setJoined((prev) => new Set([...prev, circleId]));
      const circle = circles.find((c) => c.id === circleId);
      if (circle) setOpenCircle(circle);
      toast("Joined circle!", "success");
    } else {
      const { error } = await res.json().catch(() => ({ error: "Failed" }));
      toast(error || "Failed to join", "error");
    }
  };

  if (loading) {
    return <div className="p-4 space-y-3">{[...Array(3)].map((_, i) => <div key={i} className="h-20 shimmer rounded-xl" />)}</div>;
  }

  return (
    <div className="flex flex-col h-full">
      {user && (
        <div className="p-3 border-b border-bg-border shrink-0">
          <Button size="sm" className="w-full" onClick={() => setShowCreate(true)}>
            <PlusIcon size={14} /> New 24h Circle
          </Button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {circles.length === 0 && (
          <div className="flex flex-col items-center justify-center h-32 gap-2">
            <CircleIcon size={24} className="text-text-subtle" />
            <p className="text-sm text-text-muted">No active circles</p>
            <p className="text-xs text-text-subtle">Create one — it lasts 24 hours</p>
          </div>
        )}

        {circles.map((circle) => {
          const isJoined = joined.has(circle.id);
          const timeLeft = formatDistanceToNow(new Date(circle.expiresAt), { addSuffix: true });

          return (
            <div key={circle.id} className="p-4 rounded-xl bg-bg-elevated border border-bg-border hover:border-primary/30 transition-all">
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-text truncate">{circle.name}</h3>
                  <div className="flex items-center gap-3 mt-1 text-xs text-text-muted">
                    <span className="flex items-center gap-1"><UsersIcon size={10} /> {circle._count.members} members</span>
                    <span className="flex items-center gap-1"><MessageIcon size={10} /> {circle._count.messages} msgs</span>
                    <span className="flex items-center gap-1"><ClockIcon size={10} /> expires {timeLeft}</span>
                  </div>
                </div>
              </div>

              {isJoined ? (
                <Button size="sm" variant="cyan" className="w-full" onClick={() => setOpenCircle(circle)}>
                  <MessageIcon size={12} /> Open Chat
                </Button>
              ) : (
                <Button size="sm" variant="secondary" className="w-full" onClick={() => joinCircle(circle.id)}>
                  <PlusIcon size={12} /> Join Circle
                </Button>
              )}
            </div>
          );
        })}
      </div>

      {/* Create modal */}
      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="New Circle" size="sm">
        <div className="p-4 space-y-4">
          <p className="text-sm text-text-muted">Create a temporary group for people here. It disappears after 24 hours.</p>
          <Input label="Circle Name" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Cafe study group" maxLength={60} autoFocus />
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button className="flex-1" loading={creating} onClick={createCircle}>Create</Button>
          </div>
        </div>
      </Modal>

      {/* Circle chat modal */}
      <Modal open={!!openCircle} onClose={() => setOpenCircle(null)} title={openCircle?.name || ""} size="lg">
        <div className="h-96">
          {openCircle && <ChatPanel circleId={openCircle.id} />}
        </div>
      </Modal>
    </div>
  );
}
