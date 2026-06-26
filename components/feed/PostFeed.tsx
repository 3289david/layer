"use client";
import { useState, useEffect, useCallback } from "react";
import PostCard from "./PostCard";
import { CameraIcon } from "@/components/ui/Icons";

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

interface PostFeedProps {
  placeId?: string;
  userLat?: number;
  userLng?: number;
  userId?: string;
  dateFilter?: string;
}

export default function PostFeed({ placeId, userLat, userLng, userId, dateFilter }: PostFeedProps) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasMore, setHasMore] = useState(true);

  const fetchPosts = useCallback(async (before?: string) => {
    const params = new URLSearchParams();
    if (placeId) params.set("placeId", placeId);
    if (userId) params.set("userId", userId);
    if (userLat) params.set("lat", String(userLat));
    if (userLng) params.set("lng", String(userLng));
    if (before) params.set("before", before);
    if (dateFilter) params.set("date", dateFilter);

    const res = await fetch(`/api/posts?${params}`);
    if (!res.ok) { setLoading(false); return; }

    const { posts: newPosts } = await res.json();
    setPosts((prev) => before ? [...prev, ...newPosts] : newPosts);
    setHasMore(newPosts.length === 30);
    setLoading(false);
  }, [placeId, userLat, userLng, userId, dateFilter]);

  useEffect(() => {
    setLoading(true);
    setPosts([]);
    fetchPosts();
  }, [fetchPosts]);

  const loadMore = () => {
    if (posts.length === 0) return;
    fetchPosts(posts[posts.length - 1].createdAt);
  };

  if (loading) {
    return (
      <div className="p-4 space-y-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="flex gap-3">
            <div className="w-8 h-8 rounded-full shimmer shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-24 shimmer rounded" />
              <div className="h-3 w-full shimmer rounded" />
              <div className="h-3 w-3/4 shimmer rounded" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (posts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-40 gap-3">
        <CameraIcon size={28} className="text-text-subtle" />
        <p className="text-text-muted text-sm">No posts yet{dateFilter ? " on this date" : ""}</p>
      </div>
    );
  }

  return (
    <div>
      {posts.map((post) => (
        <PostCard key={post.id} post={post} />
      ))}
      {hasMore && (
        <div className="p-4 text-center">
          <button
            onClick={loadMore}
            className="text-sm text-text-muted hover:text-primary transition-colors"
          >
            Load more
          </button>
        </div>
      )}
    </div>
  );
}
