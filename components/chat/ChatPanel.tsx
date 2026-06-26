"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useSocket } from "@/hooks/useSocket";
import Avatar from "@/components/ui/Avatar";
import { SendIcon, MessageIcon } from "@/components/ui/Icons";
import { formatDistanceToNow } from "date-fns";
import { toast } from "@/components/ui/Toast";
import { clsx } from "clsx";

interface Message {
  id: string;
  content: string;
  createdAt: string;
  user: { id: string; username: string; name: string; avatar?: string };
}

export default function ChatPanel({ placeId, circleId }: { placeId?: string; circleId?: string }) {
  const { user } = useAuth();
  const { emit, on } = useSocket();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const fetchMessages = useCallback(async () => {
    const params = new URLSearchParams();
    if (placeId) params.set("placeId", placeId);

    const endpoint = circleId ? `/api/circles/${circleId}/messages` : `/api/messages?${params}`;
    const token = localStorage.getItem("layer_token");

    const res = await fetch(endpoint, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });

    if (res.ok) {
      const data = await res.json();
      setMessages(data.messages || []);
    }
    setLoading(false);
  }, [placeId, circleId]);

  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  useEffect(() => {
    if (circleId) {
      emit("join:circle", { circleId });
    }

    const off = on("message:new", (msg: any) => {
      const targetId = circleId ? msg.circleId : msg.placeId;
      const myId = circleId || placeId;
      if (targetId === myId) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === msg.id)) return prev;
          return [...prev, msg];
        });
      }
    });

    return () => { off(); };
  }, [placeId, circleId, emit, on]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = () => {
    if (!input.trim() || !user) return;
    if (!emit) { toast("Not connected", "error"); return; }

    if (circleId) {
      emit("message:circle", { circleId, content: input.trim() });
    } else {
      emit("message:place", { placeId, content: input.trim() });
    }
    setInput("");
    inputRef.current?.focus();
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-32 gap-2">
            <MessageIcon size={24} className="text-text-subtle" />
            <p className="text-xs text-text-muted">No messages yet. Say hi!</p>
          </div>
        )}
        {messages.map((msg) => (
          <div key={msg.id} className="flex items-start gap-2.5 animate-fade-in">
            <Avatar src={msg.user.avatar} name={msg.user.name} size="xs" className="shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <div className="flex items-baseline gap-2">
                <span className="text-xs font-semibold text-text">{msg.user.name}</span>
                <span className="text-xs text-text-subtle">
                  {formatDistanceToNow(new Date(msg.createdAt), { addSuffix: true })}
                </span>
              </div>
              <p className="text-sm text-text mt-0.5 break-words leading-relaxed">{msg.content}</p>
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      {user ? (
        <div className="p-3 border-t border-bg-border shrink-0">
          <div className="flex items-center gap-2 bg-bg-elevated border border-bg-border rounded-xl px-3 py-2 focus-within:border-primary/50 transition-all">
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
              placeholder="Message..."
              className="flex-1 bg-transparent text-sm text-text placeholder:text-text-subtle focus:outline-none"
              maxLength={500}
            />
            <button
              onClick={send}
              disabled={!input.trim()}
              className="text-primary disabled:text-text-subtle transition-colors"
            >
              <SendIcon size={16} />
            </button>
          </div>
        </div>
      ) : (
        <div className="p-3 border-t border-bg-border text-center">
          <p className="text-xs text-text-muted">
            <a href="/login" className="text-primary hover:underline">Sign in</a> to chat
          </p>
        </div>
      )}
    </div>
  );
}
