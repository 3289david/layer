"use client";
import { useState } from "react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { getStoredToken } from "@/hooks/useAuth";
import { toast } from "@/components/ui/Toast";

interface CreateEventModalProps {
  lat: number;
  lng: number;
  placeId?: string;
  onClose: () => void;
  onCreated: (event: any) => void;
}

export default function CreateEventModal({ lat, lng, placeId, onClose, onCreated }: CreateEventModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [category, setCategory] = useState("general");
  const [maxAttendees, setMaxAttendees] = useState("");
  const [isSecret, setIsSecret] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!title.trim() || !startsAt || !endsAt) {
      toast("Fill in required fields", "error");
      return;
    }
    if (new Date(endsAt) <= new Date(startsAt)) {
      toast("End time must be after start time", "error");
      return;
    }
    setSubmitting(true);

    const res = await fetch("/api/events", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${getStoredToken()}`,
      },
      body: JSON.stringify({
        title,
        description,
        lat,
        lng,
        placeId,
        startsAt,
        endsAt,
        category,
        maxAttendees: maxAttendees ? parseInt(maxAttendees) : undefined,
        isSecret,
      }),
    });

    if (res.ok) {
      const { event } = await res.json();
      onCreated(event);
    } else {
      const { error } = await res.json().catch(() => ({ error: "Failed" }));
      toast(error || "Failed to create event", "error");
    }
    setSubmitting(false);
  };

  const now = new Date().toISOString().slice(0, 16);

  return (
    <Modal open onClose={onClose} title="Create Event">
      <div className="p-4 space-y-4">
        <Input label="Title *" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What's happening?" maxLength={100} />
        <Textarea label="Description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Tell people what to expect..." rows={3} />

        <div className="grid grid-cols-2 gap-3">
          <Input label="Starts at *" type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} min={now} />
          <Input label="Ends at *" type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} min={startsAt || now} />
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium text-text-muted uppercase tracking-wider">Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="bg-bg-elevated border border-bg-border rounded-xl px-4 py-3 text-sm text-text focus:border-primary/50 transition-all"
          >
            <option value="general">General</option>
            <option value="music">Music</option>
            <option value="sports">Sports</option>
            <option value="food">Food & Drink</option>
            <option value="meetup">Meetup</option>
            <option value="art">Art</option>
            <option value="study">Study</option>
            <option value="game">Gaming</option>
          </select>
        </div>

        <Input label="Max attendees (optional)" type="number" value={maxAttendees} onChange={(e) => setMaxAttendees(e.target.value)} placeholder="Unlimited" min={2} />

        <label className="flex items-center gap-3 cursor-pointer">
          <input type="checkbox" checked={isSecret} onChange={(e) => setIsSecret(e.target.checked)} className="w-4 h-4" />
          <span className="text-sm text-text">Secret event (only visible to people here)</span>
        </label>

        <div className="flex gap-2">
          <Button variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>
          <Button className="flex-1" loading={submitting} onClick={handleSubmit}>Create Event</Button>
        </div>
      </div>
    </Modal>
  );
}
