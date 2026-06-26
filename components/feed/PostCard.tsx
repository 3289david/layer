"use client";
import { useState } from "react";
import { formatDistanceToNow } from "date-fns";
import Avatar from "@/components/ui/Avatar";
import { HeartIcon, HeartFilledIcon, CommentIcon, LocationIcon, ShareIcon } from "@/components/ui/Icons";
import { getStoredToken } from "@/hooks/useAuth";
import { toast } from "@/components/ui/Toast";
import { clsx } from "clsx";

interface Post {
  id: string;
  content?: string;
  imageUrl?: string;
  lat: number;
  lng: number;
  distance?: number;
  createdAt: string;
  user: { id: string; username: string; name: string; avatar?: string };
  place?: { id: string; name: string } | null;
  _count: { likes: number; comments: number };
}

export default function PostCard({ post, onComment }: { post: Post; onComment?: () => void }) {
  const [likes, setLikes] = useState(post._count.likes);
  const [liked, setLiked] = useState(false);
  const [liking, setLiking] = useState(false);

  const handleLike = async () => {
    const token = getStoredToken();
    if (!token) { toast("Sign in to like posts", "error"); return; }
    if (liking) return;
    setLiking(true);

    const optimistic = !liked;
    setLiked(optimistic);
    setLikes((p) => p + (optimistic ? 1 : -1));

    const res = await fetch(`/api/posts/${post.id}/like`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });

    if (res.ok) {
      const { liked: serverLiked, count } = await res.json();
      setLiked(serverLiked);
      setLikes(count);
    } else {
      setLiked(!optimistic);
      setLikes((p) => p + (optimistic ? -1 : 1));
    }
    setLiking(false);
  };

  return (
    <article className="p-4 border-b border-bg-border last:border-0 animate-fade-in">
      <div className="flex items-start gap-3">
        <a href={`/profile/${post.user.username}`}>
          <Avatar src={post.user.avatar} name={post.user.name} size="sm" />
        </a>
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-2">
            <a href={`/profile/${post.user.username}`} className="font-semibold text-sm text-text hover:text-primary transition-colors">
              {post.user.name}
            </a>
            <span className="text-xs text-text-subtle">
              {formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}
            </span>
          </div>

          {post.place && (
            <div className="flex items-center gap-1 mt-0.5 mb-1">
              <LocationIcon size={10} className="text-primary" />
              <span className="text-xs text-primary">{post.place.name}</span>
            </div>
          )}

          {post.content && (
            <p className="text-sm text-text mt-1 leading-relaxed whitespace-pre-wrap break-words">{post.content}</p>
          )}

          {post.imageUrl && (
            <div className="mt-2 rounded-xl overflow-hidden border border-bg-border">
              <img
                src={post.imageUrl}
                alt="Post image"
                className="w-full max-h-80 object-cover"
                loading="lazy"
              />
            </div>
          )}

          <div className="flex items-center gap-4 mt-3">
            <button
              onClick={handleLike}
              className={clsx(
                "flex items-center gap-1.5 text-xs transition-all hover:scale-105 active:scale-95",
                liked ? "text-red-400" : "text-text-muted hover:text-red-400"
              )}
            >
              {liked ? <HeartFilledIcon size={15} /> : <HeartIcon size={15} />}
              <span>{likes}</span>
            </button>

            <button
              onClick={onComment}
              className="flex items-center gap-1.5 text-xs text-text-muted hover:text-accent-cyan transition-colors"
            >
              <CommentIcon size={15} />
              <span>{post._count.comments}</span>
            </button>

            {post.distance !== undefined && (
              <span className="text-xs text-text-subtle ml-auto">
                {post.distance < 1000 ? `${post.distance}m` : `${(post.distance / 1000).toFixed(1)}km`}
              </span>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
