"use client";
import { useState, useEffect } from "react";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import PostFeed from "@/components/feed/PostFeed";
import { AwardIcon, LocationIcon, CalendarIcon, UsersIcon, FollowIcon, UnfollowIcon, LogOutIcon, EditIcon } from "@/components/ui/Icons";
import { format } from "date-fns";
import { useAuth } from "@/hooks/useAuth";
import { getStoredToken } from "@/hooks/useAuth";
import { toast } from "@/components/ui/Toast";
import { clsx } from "clsx";

interface BadgeData {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: string;
  userBadges: Array<{ earnedAt: string }>;
}

interface UserData {
  id: string;
  username: string;
  name: string;
  avatar?: string;
  bio?: string;
  interests: string[];
  socialMode: string;
  status?: string;
  createdAt: string;
  isFollowing?: boolean;
  userBadges: Array<{ badge: BadgeData; earnedAt: string }>;
  visits: Array<{ place: { id: string; name: string; type: string } }>;
  _count: { posts: number; visits: number; followers: number; following: number; userBadges: number };
}

export default function ProfilePanel({ username, isSelf }: { username: string; isSelf?: boolean }) {
  const { user: currentUser, logout } = useAuth();
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);
  const [following, setFollowing] = useState(false);
  const [tab, setTab] = useState<"posts" | "badges" | "places">("posts");

  useEffect(() => {
    fetch(`/api/users/${username}`, {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
      .then((r) => r.json())
      .then(({ user }) => {
        setUserData(user);
        setFollowing(user?.isFollowing || false);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [username]);

  if (loading) {
    return (
      <div className="p-4 space-y-4 pt-14">
        <div className="flex items-center gap-4">
          <div className="w-20 h-20 rounded-full shimmer" />
          <div className="flex-1 space-y-2">
            <div className="h-5 w-32 shimmer rounded" />
            <div className="h-3 w-20 shimmer rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (!userData) {
    return <div className="flex items-center justify-center h-full text-text-muted">User not found</div>;
  }

  const BADGE_ICON_MAP: Record<string, React.ReactNode> = {
    footprints: <LocationIcon size={16} />,
    compass: <LocationIcon size={16} />,
    map: <LocationIcon size={16} />,
    globe: <LocationIcon size={16} />,
    camera: <EditIcon size={16} />,
    book: <EditIcon size={16} />,
    star: <AwardIcon size={16} />,
    calendar: <CalendarIcon size={16} />,
    users: <UsersIcon size={16} />,
    layers: <AwardIcon size={16} />,
    pen: <EditIcon size={16} />,
    circle: <AwardIcon size={16} />,
  };

  return (
    <div className="min-h-screen bg-bg pb-20">
      {/* Cover */}
      <div className="h-32 bg-gradient-to-br from-primary/30 via-bg-elevated to-accent-cyan/10 relative">
        {isSelf && (
          <div className="absolute top-14 right-4 flex gap-2">
            <button className="p-2 glass rounded-xl text-text-muted hover:text-text transition-colors">
              <EditIcon size={16} />
            </button>
            <button
              onClick={logout}
              className="p-2 glass rounded-xl text-red-400 hover:text-red-300 transition-colors"
            >
              <LogOutIcon size={16} />
            </button>
          </div>
        )}
      </div>

      {/* Avatar area */}
      <div className="px-4 pb-4">
        <div className="flex items-end justify-between -mt-10 mb-4">
          <div className="ring-4 ring-bg rounded-full">
            <Avatar src={userData.avatar} name={userData.name} size="xl" />
          </div>
          {!isSelf && currentUser && (
            <Button
              variant={following ? "secondary" : "primary"}
              size="sm"
              onClick={async () => {
                toast("Follow feature coming soon", "info");
              }}
            >
              {following ? <><UnfollowIcon size={14} /> Unfollow</> : <><FollowIcon size={14} /> Follow</>}
            </Button>
          )}
        </div>

        <div className="mb-4">
          <h1 className="text-xl font-bold text-text">{userData.name}</h1>
          <p className="text-sm text-text-muted">@{userData.username}</p>
          {userData.status && (
            <p className="text-sm text-accent-cyan mt-1">{userData.status}</p>
          )}
          {userData.bio && (
            <p className="text-sm text-text mt-2 leading-relaxed">{userData.bio}</p>
          )}
          {userData.interests.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-2">
              {userData.interests.map((i) => (
                <span key={i} className="px-2 py-1 rounded-full text-xs bg-primary/10 text-primary border border-primary/20">{i}</span>
              ))}
            </div>
          )}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-2 mb-4">
          {[
            { label: "Posts", value: userData._count.posts },
            { label: "Places", value: userData._count.visits },
            { label: "Followers", value: userData._count.followers },
            { label: "Badges", value: userData._count.userBadges },
          ].map(({ label, value }) => (
            <div key={label} className="text-center p-2 bg-bg-elevated rounded-xl">
              <p className="text-lg font-bold text-text">{value}</p>
              <p className="text-[10px] text-text-muted">{label}</p>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-bg-elevated rounded-xl p-1 mb-4">
          {(["posts", "badges", "places"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={clsx(
                "flex-1 py-2 rounded-lg text-xs font-medium capitalize transition-all",
                tab === t ? "bg-primary text-white" : "text-text-muted hover:text-text"
              )}
            >
              {t}
            </button>
          ))}
        </div>

        {tab === "posts" && (
          <div className="bg-bg-elevated rounded-xl overflow-hidden">
            <PostFeed userId={userData.id} />
          </div>
        )}

        {tab === "badges" && (
          <div className="grid grid-cols-2 gap-3">
            {userData.userBadges.length === 0 && (
              <div className="col-span-2 text-center py-8 text-text-muted text-sm">No badges yet</div>
            )}
            {userData.userBadges.map(({ badge, earnedAt }) => (
              <div key={badge.id} className="p-4 rounded-xl bg-bg-elevated border border-bg-border">
                <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center mb-3 text-primary">
                  {BADGE_ICON_MAP[badge.icon] || <AwardIcon size={20} />}
                </div>
                <p className="font-semibold text-sm text-text">{badge.name}</p>
                <p className="text-xs text-text-muted mt-0.5">{badge.description}</p>
                <p className="text-[10px] text-text-subtle mt-2">
                  {format(new Date(earnedAt), "MMM d, yyyy")}
                </p>
              </div>
            ))}
          </div>
        )}

        {tab === "places" && (
          <div className="space-y-3">
            {userData.visits.length === 0 && (
              <div className="text-center py-8 text-text-muted text-sm">No places visited yet</div>
            )}
            {userData.visits.map(({ place }) => (
              <a
                key={place.id}
                href={`/place/${place.id}`}
                className="flex items-center gap-3 p-3 rounded-xl bg-bg-elevated border border-bg-border hover:border-primary/30 transition-all block"
              >
                <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
                  <LocationIcon size={18} className="text-primary" />
                </div>
                <div>
                  <p className="font-medium text-sm text-text">{place.name}</p>
                  <p className="text-xs text-text-muted capitalize">{place.type}</p>
                </div>
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
