"use client";
import { useState } from "react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { getStoredToken } from "@/hooks/useAuth";
import { toast } from "@/components/ui/Toast";
import { LocationIcon } from "@/components/ui/Icons";

interface CreatePlaceModalProps {
  lat: number;
  lng: number;
  onClose: () => void;
  onCreated: (place: any) => void;
}

const PLACE_TYPES = [
  { value: "cafe", label: "Cafe" },
  { value: "restaurant", label: "Restaurant" },
  { value: "park", label: "Park" },
  { value: "school", label: "School / University" },
  { value: "gym", label: "Gym" },
  { value: "mall", label: "Shopping Mall" },
  { value: "hospital", label: "Hospital" },
  { value: "general", label: "General Place" },
];

export default function CreatePlaceModal({ lat, lng, onClose, onCreated }: CreatePlaceModalProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState("general");
  const [address, setAddress] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!name.trim()) { toast("Place name required", "error"); return; }
    setSubmitting(true);

    const res = await fetch("/api/places", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${getStoredToken()}` },
      body: JSON.stringify({ name, description, lat, lng, type, address }),
    });

    if (res.ok) {
      const { place } = await res.json();
      onCreated(place);
    } else {
      const data = await res.json().catch(() => ({ error: "Failed" }));
      if (res.status === 409) {
        toast(`A place already exists here: "${data.existing?.name}"`, "info");
      } else {
        toast(data.error || "Failed to create place", "error");
      }
    }
    setSubmitting(false);
  };

  return (
    <Modal open onClose={onClose} title="Add a Place">
      <div className="p-4 space-y-4">
        <div className="flex items-center gap-2 text-xs text-text-muted">
          <LocationIcon size={12} className="text-primary" />
          <span>{lat.toFixed(5)}, {lng.toFixed(5)}</span>
        </div>

        <Input label="Place Name *" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Blue Bottle Coffee" maxLength={100} autoFocus />
        <Textarea label="Description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What's this place about?" rows={2} />
        <Input label="Address" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Street address (optional)" />

        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium text-text-muted uppercase tracking-wider">Type</label>
          <div className="grid grid-cols-2 gap-2">
            {PLACE_TYPES.map((pt) => (
              <button
                key={pt.value}
                type="button"
                onClick={() => setType(pt.value)}
                className={`px-3 py-2 rounded-xl text-xs font-medium text-left transition-all ${
                  type === pt.value
                    ? "bg-primary/20 border border-primary/40 text-primary"
                    : "bg-bg-elevated border border-bg-border text-text-muted hover:text-text"
                }`}
              >
                {pt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-2">
          <Button variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>
          <Button className="flex-1" loading={submitting} onClick={handleSubmit}>Create Place</Button>
        </div>
      </div>
    </Modal>
  );
}
