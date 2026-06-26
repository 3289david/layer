"use client";
import { useEffect, useRef, useState, useCallback } from "react";
import { CloseIcon, NoteIcon } from "@/components/ui/Icons";
import { haversineDistance } from "@/lib/geo";

interface ArNote {
  id: string;
  content: string;
  color: string;
  lat: number;
  lng: number;
  distance: number;
  user: { username: string; name: string };
}

interface ArCameraProps {
  userLat: number;
  userLng: number;
  onClose: () => void;
}

export default function ArCamera({ userLat, userLng, onClose }: ArCameraProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [notes, setNotes] = useState<ArNote[]>([]);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [heading, setHeading] = useState<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Start camera
  useEffect(() => {
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "environment" }, audio: false })
      .then((stream) => {
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      })
      .catch((err) => setCameraError(err.message));

    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  // Request device orientation for compass
  useEffect(() => {
    const handler = (e: DeviceOrientationEvent) => {
      const alpha = (e as any).webkitCompassHeading ?? e.alpha;
      if (alpha !== null) setHeading(alpha);
    };

    if (typeof DeviceOrientationEvent !== "undefined" && (DeviceOrientationEvent as any).requestPermission) {
      (DeviceOrientationEvent as any).requestPermission()
        .then(() => window.addEventListener("deviceorientation", handler))
        .catch(() => {});
    } else {
      window.addEventListener("deviceorientation", handler);
    }

    return () => window.removeEventListener("deviceorientation", handler);
  }, []);

  // Fetch nearby AR notes
  useEffect(() => {
    fetch(`/api/ar-notes?lat=${userLat}&lng=${userLng}&radius=100`)
      .then((r) => r.json())
      .then(({ notes }) => setNotes(notes || []))
      .catch(() => {});
  }, [userLat, userLng]);

  // Calculate AR overlay position based on bearing
  const getOverlayStyle = useCallback((noteLat: number, noteLng: number) => {
    if (heading === null) {
      // Without compass, position notes based on relative lat/lng
      const dx = (noteLng - userLng) * 111000 * Math.cos(userLat * Math.PI / 180);
      const dy = (noteLat - userLat) * 111000;
      const angle = Math.atan2(dx, dy) * (180 / Math.PI);
      const left = 50 + (angle / 90) * 40;
      const top = 30 + Math.random() * 30;
      return { left: `${Math.max(5, Math.min(95, left))}%`, top: `${top}%` };
    }

    const dLng = noteLng - userLng;
    const dLat = noteLat - userLat;
    const bearing = Math.atan2(dLng, dLat) * (180 / Math.PI);
    const relativeBearing = ((bearing - heading + 360) % 360);
    const left = (relativeBearing / 360) * 100;
    return { left: `${Math.max(5, Math.min(95, left))}%`, top: "30%" };
  }, [heading, userLat, userLng]);

  return (
    <div className="fixed inset-0 z-50 bg-black">
      <button
        onClick={onClose}
        className="absolute top-4 right-4 z-10 p-2 rounded-full bg-black/50 text-white"
      >
        <CloseIcon size={20} />
      </button>

      <div className="absolute top-4 left-4 z-10 px-3 py-1.5 rounded-full bg-black/50 text-xs text-white font-medium">
        AR View — {notes.length} note{notes.length !== 1 ? "s" : ""} nearby
      </div>

      {cameraError ? (
        <div className="flex flex-col items-center justify-center h-full gap-4 text-white">
          <NoteIcon size={40} className="text-primary" />
          <p className="text-sm text-center px-8">Camera not available.<br />Allow camera access to use AR view.</p>
          <p className="text-xs text-gray-400">{cameraError}</p>
          <button onClick={onClose} className="px-4 py-2 rounded-xl bg-primary text-white text-sm">Close</button>
        </div>
      ) : (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-cover"
        />
      )}

      {/* AR overlay notes */}
      {!cameraError && notes.map((note) => {
        const style = getOverlayStyle(note.lat, note.lng);
        return (
          <div
            key={note.id}
            className="absolute pointer-events-none transform -translate-x-1/2 -translate-y-1/2 z-20"
            style={style}
          >
            <div
              className="px-3 py-2 rounded-xl max-w-[160px] text-xs font-medium shadow-2xl"
              style={{
                background: note.color + "dd",
                color: note.color === "#ffffff" ? "#000" : "#fff",
                backdropFilter: "blur(8px)",
                border: `1px solid ${note.color}44`,
              }}
            >
              {note.content}
              <div className="text-[9px] opacity-70 mt-1">
                {note.distance}m — {note.user.name}
              </div>
            </div>
            {/* Connection line down */}
            <div className="w-px h-6 mx-auto" style={{ background: note.color + "88" }} />
            <div className="w-2 h-2 rounded-full mx-auto" style={{ background: note.color }} />
          </div>
        );
      })}
    </div>
  );
}
