"use client";
import { useState, useRef } from "react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Input";
import { ImageIcon, CloseIcon, LocationIcon } from "@/components/ui/Icons";
import { getStoredToken } from "@/hooks/useAuth";
import { toast } from "@/components/ui/Toast";

interface CreatePostModalProps {
  lat: number;
  lng: number;
  placeId?: string;
  placeName?: string;
  onClose: () => void;
  onCreated: () => void;
}

export default function CreatePostModal({ lat, lng, placeId, placeName, onClose, onCreated }: CreatePostModalProps) {
  const [content, setContent] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    setUploading(true);
    const preview = URL.createObjectURL(file);
    setImagePreview(preview);

    const form = new FormData();
    form.append("file", file);

    const res = await fetch("/api/upload", {
      method: "POST",
      headers: { Authorization: `Bearer ${getStoredToken()}` },
      body: form,
    });

    if (res.ok) {
      const { url } = await res.json();
      setImageUrl(url);
    } else {
      toast("Upload failed", "error");
      setImagePreview(null);
    }
    setUploading(false);
  };

  const handleSubmit = async () => {
    if (!content.trim() && !imageUrl) {
      toast("Add text or an image", "error");
      return;
    }
    setSubmitting(true);

    const res = await fetch("/api/posts", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${getStoredToken()}`,
      },
      body: JSON.stringify({ content, imageUrl, lat, lng, placeId }),
    });

    if (res.ok) {
      onCreated();
    } else {
      const { error } = await res.json().catch(() => ({ error: "Failed to post" }));
      toast(error || "Failed to post", "error");
    }
    setSubmitting(false);
  };

  return (
    <Modal open onClose={onClose} title="Share a moment">
      <div className="p-4 space-y-4">
        {placeName && (
          <div className="flex items-center gap-2 text-sm text-primary">
            <LocationIcon size={14} />
            <span>{placeName}</span>
          </div>
        )}

        <Textarea
          placeholder="What's happening here?"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={4}
          maxLength={500}
          autoFocus
        />

        {imagePreview ? (
          <div className="relative rounded-xl overflow-hidden border border-bg-border">
            <img src={imagePreview} alt="Preview" className="w-full max-h-48 object-cover" />
            {uploading && (
              <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                <div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              </div>
            )}
            <button
              onClick={() => { setImagePreview(null); setImageUrl(null); }}
              className="absolute top-2 right-2 p-1 rounded-lg bg-black/50 text-white hover:bg-black/70"
            >
              <CloseIcon size={14} />
            </button>
          </div>
        ) : (
          <button
            onClick={() => fileRef.current?.click()}
            className="w-full flex items-center gap-2 justify-center p-3 rounded-xl border border-dashed border-bg-border hover:border-primary/50 text-text-muted hover:text-text transition-all text-sm"
          >
            <ImageIcon size={16} />
            Add photo
          </button>
        )}

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
        />

        <div className="flex gap-2">
          <Button variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>
          <Button
            className="flex-1"
            loading={submitting || uploading}
            onClick={handleSubmit}
          >
            Post
          </Button>
        </div>
      </div>
    </Modal>
  );
}
