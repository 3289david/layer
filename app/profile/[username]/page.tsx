"use client";
import { useParams } from "next/navigation";
import ProfilePanel from "@/components/profile/ProfilePanel";
import { ArrowLeftIcon } from "@/components/ui/Icons";
import { ToastProvider } from "@/components/ui/Toast";
import { useAuth } from "@/hooks/useAuth";

export default function ProfilePage() {
  const params = useParams();
  const username = params.username as string;
  const { user } = useAuth();

  return (
    <>
      <ToastProvider />
      <div className="min-h-screen bg-bg">
        <div className="fixed top-0 inset-x-0 z-40 glass-dark border-b border-bg-border p-4 flex items-center gap-3">
          <a href="/" className="p-1.5 rounded-lg hover:bg-bg-elevated text-text-muted hover:text-text transition-colors">
            <ArrowLeftIcon size={18} />
          </a>
          <span className="text-sm font-semibold text-text">@{username}</span>
        </div>
        <div className="pt-16">
          <ProfilePanel username={username} isSelf={user?.username === username} />
        </div>
      </div>
    </>
  );
}
