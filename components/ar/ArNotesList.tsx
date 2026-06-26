"use client";
import { useState, useEffect } from "react";
import { NoteIcon, PlusIcon, ClockIcon } from "@/components/ui/Icons";
import Button from "@/components/ui/Button";
import { useAuth } from "@/hooks/useAuth";
import { getStoredToken } from "@/hooks/useAuth";
import { toast } from "@/components/ui/Toast";
import { formatDistanceToNow } from "date-fns";
import Modal from "@/components/ui/Modal";
import { Textarea } from "@/components/ui/Input";
import Avatar from "@/components/ui/Avatar";

interface ArNote {
  id: string;
  content: string;
  color: string;
  fontSize: number;
  createdAt: string;
  expiresAt?: string;
  user: { username: string; name: string; avatar?: string };
}

const COLORS = ["#7c3aed", "#06b6d4", "#ec4899", "#f59e0b", "#10b981", "#ef4444", "#ffffff"];

export default function ArNotesList({ placeId, userLat, userLng }: { placeId: string; userLat: number; userLng: number }) {
  const { user } = useAuth();
  const [notes, setNotes] = useState<ArNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [content, setContent] = useState("");
  const [color, setColor] = useState("#7c3aed");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch(`/api/ar-notes?placeId=${placeId}`)
      .then((r) => r.json())
      .then(({ notes }) => { setNotes(notes || []); setLoading(false); })
      .catch(() => setLoading(false));
  }, [placeId]);

  const createNote = async () => {
    if (!content.trim()) { toast("Write something", "error"); return; }
    setSubmitting(true);

    const res = await fetch("/api/ar-notes", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${getStoredToken()}` },
      body: JSON.stringify({ content, lat: userLat, lng: userLng, placeId, color }),
    });

    if (res.ok) {
      const { note } = await res.json();
      setNotes((prev) => [note, ...prev]);
      setShowCreate(false);
      setContent("");
      toast("AR note left!", "success");
    } else {
      toast("Failed to create note", "error");
    }
    setSubmitting(false);
  };

  if (loading) {
    return <div className="p-4 space-y-3">{[...Array(3)].map((_, i) => <div key={i} className="h-20 shimmer rounded-xl" />)}</div>;
  }

  return (
    <div className="flex flex-col h-full">
      {user && (
        <div className="p-3 border-b border-bg-border shrink-0">
          <Button size="sm" className="w-full" onClick={() => setShowCreate(true)}>
            <PlusIcon size={14} /> Leave AR Note
          </Button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {notes.length === 0 && (
          <div className="flex flex-col items-center justify-center h-32 gap-2">
            <NoteIcon size={24} className="text-text-subtle" />
            <p className="text-sm text-text-muted">No AR notes yet</p>
            <p className="text-xs text-text-subtle">Leave a note for people who visit</p>
          </div>
        )}

        {notes.map((note) => (
          <div
            key={note.id}
            className="p-4 rounded-xl border transition-all hover:scale-[1.01]"
            style={{
              borderColor: note.color + "40",
              background: note.color + "10",
            }}
          >
            <div className="flex items-start gap-3">
              <div className="w-3 h-3 rounded-full shrink-0 mt-1.5" style={{ background: note.color }} />
              <div className="flex-1 min-w-0">
                <p className="text-sm text-text leading-relaxed" style={{ fontSize: note.fontSize }}>
                  {note.content}
                </p>
                <div className="flex items-center gap-2 mt-2">
                  <Avatar src={note.user.avatar} name={note.user.name} size="xs" />
                  <span className="text-xs text-text-muted">{note.user.name}</span>
                  <span className="text-xs text-text-subtle">
                    {formatDistanceToNow(new Date(note.createdAt), { addSuffix: true })}
                  </span>
                  {note.expiresAt && (
                    <span className="text-xs text-text-subtle ml-auto flex items-center gap-1">
                      <ClockIcon size={10} />
                      {formatDistanceToNow(new Date(note.expiresAt))} left
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Leave AR Note" size="sm">
        <div className="p-4 space-y-4">
          <p className="text-sm text-text-muted">Leave a note visible to anyone who visits this place. Lasts 7 days.</p>
          <Textarea
            label="Your note"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Great coffee here..."
            rows={4}
            maxLength={200}
            autoFocus
          />
          <div className="flex flex-col gap-2">
            <label className="text-xs font-medium text-text-muted uppercase tracking-wider">Color</label>
            <div className="flex gap-2">
              {COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  className="w-7 h-7 rounded-full transition-transform hover:scale-110"
                  style={{
                    background: c,
                    outline: color === c ? `2px solid ${c}` : "none",
                    outlineOffset: "2px",
                  }}
                />
              ))}
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button className="flex-1" loading={submitting} onClick={createNote} style={{ background: color }}>
              Leave Note
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
