"use client";

import { useState, useEffect, useRef } from "react";
import { useAuthStore } from "@/store/authStore";
import {
  collection,
  query,
  orderBy,
  limit,
  onSnapshot,
  addDoc,
  serverTimestamp,
  updateDoc,
  doc,
  increment
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { filterMessage } from "@/lib/moderation/wordFilter";

interface Message {
  id: string;
  text: string;
  authorName: string;
  authorTag: "Jinn" | "Pori";
  createdAt: Date | null;
  reactions: {
    heart: number;
    like: number;
    sandal: number;
  };
  replyTo?: {
    id: string;
    authorName: string;
    text: string;
  };
}

export default function Stream() {
  const user = useAuthStore((state) => state.user);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const q = query(collection(db, "global_stream"), orderBy("createdAt", "desc"), limit(50));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs: Message[] = [];
      snapshot.forEach((doc) => {
        msgs.push({ id: doc.id, ...doc.data() } as Message);
      });
      // Reverse to show oldest at top, newest at bottom
      setMessages(msgs.reverse());
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (cooldown > 0) {
      const timer = setTimeout(() => setCooldown(cooldown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [cooldown]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !user || cooldown > 0) return;

    const messageText = filterMessage(newMessage.trim());
    setNewMessage("");
    setCooldown(3); // 3 seconds cooldown

    try {
      const msgData: Record<string, unknown> = {
        text: messageText,
        authorName: user.anonymousName,
        authorTag: user.genderTag,
        authorId: user.id, // Keeping ID internal
        createdAt: serverTimestamp(),
        reactions: { heart: 0, like: 0, sandal: 0 }
      };

      if (replyingTo) {
        msgData.replyTo = {
          id: replyingTo.id,
          authorName: replyingTo.authorName,
          text: replyingTo.text
        };
      }

      await addDoc(collection(db, "global_stream"), msgData);
      setReplyingTo(null);
    } catch (err) {
      console.error("Failed to send message", err);
    }
  };

  const handleReaction = async (messageId: string, type: "heart" | "like" | "sandal") => {
    try {
      const msgRef = doc(db, "global_stream", messageId);
      await updateDoc(msgRef, {
        [`reactions.${type}`]: increment(1)
      });
    } catch (err) {
      console.error("Failed to react", err);
    }
  };

  const handleReport = async (messageId: string) => {
    try {
      await addDoc(collection(db, "reports"), {
        itemId: messageId,
        type: "message",
        reportedBy: user?.id,
        createdAt: serverTimestamp()
      });
      alert("Message reported. Our moderation system will review it.");
    } catch (err) {
      console.error("Failed to report", err);
    }
  };

  const handleBump = async (messageId: string) => {
    try {
      // Bumping simply updates the createdAt timestamp to bring it to the bottom
      const msgRef = doc(db, "global_stream", messageId);
      await updateDoc(msgRef, {
        createdAt: serverTimestamp()
      });
    } catch (err) {
      console.error("Failed to bump", err);
    }
  };

  if (!user) return <div className="p-4 flex items-center justify-center h-full">Connecting to Stream...</div>;

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)]">
      <div className="bg-black/80 backdrop-blur-md p-4 border-b border-zinc-800 sticky top-0 z-10">
        <h1 className="text-xl font-bold text-white glow-text">Stream</h1>
        <p className="text-xs text-zinc-500">The collective pulse.</p>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar">
        {messages.map((msg) => (
          <div key={msg.id} className="bg-zinc-900/40 p-3 rounded-xl border border-zinc-800/50">
            {msg.replyTo && (
              <div className="mb-2 pl-2 border-l-2 border-zinc-700">
                <p className="text-[10px] text-zinc-500">Replying to {msg.replyTo.authorName}</p>
                <p className="text-xs text-zinc-400 truncate">{msg.replyTo.text}</p>
              </div>
            )}
            <div className="flex items-center gap-2 mb-1">
              <span className="font-semibold text-zinc-200 text-sm">{msg.authorName}</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full border ${
                msg.authorTag === 'Jinn' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' : 'bg-purple-500/10 text-purple-400 border-purple-500/20'
              }`}>
                {msg.authorTag}
              </span>
            </div>
            <p className="text-zinc-300 text-sm leading-relaxed whitespace-pre-wrap">{msg.text}</p>

            <div className="flex items-center gap-4 mt-3">
              <button onClick={() => handleReaction(msg.id, 'heart')} className="flex items-center gap-1 text-zinc-500 hover:text-red-400 transition-colors">
                <span className="text-xs">❤️</span> <span className="text-xs">{msg.reactions?.heart || 0}</span>
              </button>
              <button onClick={() => handleReaction(msg.id, 'like')} className="flex items-center gap-1 text-zinc-500 hover:text-blue-400 transition-colors">
                <span className="text-xs">👍</span> <span className="text-xs">{msg.reactions?.like || 0}</span>
              </button>
              <button onClick={() => handleReaction(msg.id, 'sandal')} className="flex items-center gap-1 text-zinc-500 hover:text-yellow-600 transition-colors">
                <span className="text-xs">🩴</span> <span className="text-xs">{msg.reactions?.sandal || 0}</span>
              </button>
              <div className="flex-1" />
              <button onClick={() => setReplyingTo(msg)} className="text-[10px] text-zinc-400 hover:text-white transition-colors">
                Reply
              </button>
              <button onClick={() => handleBump(msg.id)} className="text-[10px] text-zinc-400 hover:text-white transition-colors">
                Bump
              </button>
              <button onClick={() => handleReport(msg.id)} className="text-[10px] text-zinc-600 hover:text-red-400 transition-colors">
                Report
              </button>
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <div className="p-4 bg-black border-t border-zinc-800">
        {replyingTo && (
          <div className="mb-2 flex justify-between items-center bg-zinc-900/50 px-3 py-1.5 rounded-lg border border-zinc-800">
            <span className="text-xs text-zinc-400 truncate">Replying to: {replyingTo.text}</span>
            <button onClick={() => setReplyingTo(null)} className="text-zinc-500 hover:text-white text-xs">✕</button>
          </div>
        )}
        <form onSubmit={handleSendMessage} className="flex gap-2">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder={cooldown > 0 ? `Wait ${cooldown}s...` : "Send an echo..."}
            disabled={cooldown > 0}
            className="flex-1 bg-zinc-900 border border-zinc-800 rounded-full px-4 py-2 text-sm text-white focus:outline-none focus:border-zinc-600 transition-colors disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={cooldown > 0 || !newMessage.trim()}
            className="bg-white text-black px-4 py-2 rounded-full text-sm font-semibold hover:bg-gray-200 transition-colors disabled:opacity-50"
          >
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
