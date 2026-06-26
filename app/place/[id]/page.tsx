"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ArrowLeftIcon, LocationIcon } from "@/components/ui/Icons";
import PlacePanel from "@/components/place/PlacePanel";
import { useLocation } from "@/hooks/useLocation";
import { ToastProvider } from "@/components/ui/Toast";

export default function PlacePage() {
  const params = useParams();
  const id = params.id as string;
  const { location } = useLocation();

  return (
    <>
      <ToastProvider />
      <div className="min-h-screen bg-bg flex flex-col">
        <div className="p-4 border-b border-bg-border flex items-center gap-3">
          <a href="/" className="p-1.5 rounded-lg hover:bg-bg-elevated text-text-muted hover:text-text transition-colors">
            <ArrowLeftIcon size={18} />
          </a>
          <div className="flex items-center gap-2">
            <LocationIcon size={16} className="text-primary" />
            <span className="text-sm font-semibold text-text">Place</span>
          </div>
        </div>
        <div className="flex-1">
          <PlacePanel
            placeId={id}
            userLat={location?.lat || 0}
            userLng={location?.lng || 0}
            onClose={() => window.history.back()}
          />
        </div>
      </div>
    </>
  );
}
