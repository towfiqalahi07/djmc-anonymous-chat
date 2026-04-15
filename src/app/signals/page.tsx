"use client";

import { useState, useEffect } from "react";
import { useAuthStore } from "@/store/authStore";
import {
  collection,
  query,
  orderBy,
  onSnapshot,
  addDoc,
  serverTimestamp,
  updateDoc,
  doc,
  increment,
  where,
  getDocs
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { filterMessage } from "@/lib/moderation/wordFilter";

interface Signal {
  id: string;
  text: string;
  authorName: string;
  authorTag: "Jinn" | "Pori";
  createdAt: Date | null;
  reactions: number;
  repliesCount: number;
}

interface Reply {
  id: string;
  text: string;
  authorName: string;
  authorTag: "Jinn" | "Pori";
  createdAt: Date | null;
}

export default function Signals() {
  const user = useAuthStore((state) => state.user);
  const [signals, setSignals] = useState<Signal[]>([]);
  const [newSignal, setNewSignal] = useState("");
  const [isPosting, setIsPosting] = useState(false);
  const [error, setError] = useState("");
  const [activeSignalId, setActiveSignalId] = useState<string | null>(null);
  const [replies, setReplies] = useState<Reply[]>([]);
  const [newReply, setNewReply] = useState("");

  useEffect(() => {
    const q = query(collection(db, "signals"), orderBy("createdAt", "desc"));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const sigs: Signal[] = [];
      snapshot.forEach((doc) => {
        sigs.push({ id: doc.id, ...doc.data() } as Signal);
      });
      setSignals(sigs);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!activeSignalId) return;

    const q = query(
      collection(db, "signals", activeSignalId, "replies"),
      orderBy("createdAt", "asc")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const reps: Reply[] = [];
      snapshot.forEach((doc) => {
        reps.push({ id: doc.id, ...doc.data() } as Reply);
      });
      setReplies(reps);
    });

    return () => unsubscribe();
  }, [activeSignalId]);

  const handlePostSignal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSignal.trim() || !user) return;
    setError("");

    try {
      setIsPosting(true);

      // Check daily limit (e.g., max 3 per day)
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);

      const q = query(
        collection(db, "signals"),
        where("authorId", "==", user.id),
        where("createdAt", ">=", startOfDay)
      );

      const snapshot = await getDocs(q);
      if (snapshot.size >= 3) {
        setError("You have reached your limit of 3 signals for today.");
        setIsPosting(false);
        return;
      }

      await addDoc(collection(db, "signals"), {
        text: filterMessage(newSignal.trim()),
        authorName: user.anonymousName,
        authorTag: user.genderTag,
        authorId: user.id,
        createdAt: serverTimestamp(),
        reactions: 0,
        repliesCount: 0
      });

      setNewSignal("");
    } catch (err) {
      console.error("Failed to post signal", err);
      setError("Failed to post signal.");
    } finally {
      setIsPosting(false);
    }
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReply.trim() || !user || !activeSignalId) return;

    try {
      await addDoc(collection(db, "signals", activeSignalId, "replies"), {
        text: filterMessage(newReply.trim()),
        authorName: user.anonymousName,
        authorTag: user.genderTag,
        authorId: user.id,
        createdAt: serverTimestamp()
      });

      // Increment repliesCount
      const sigRef = doc(db, "signals", activeSignalId);
      await updateDoc(sigRef, {
        repliesCount: increment(1)
      });

      setNewReply("");
    } catch (err) {
      console.error("Failed to post reply", err);
    }
  };

  const handleReact = async (signalId: string) => {
    try {
      const sigRef = doc(db, "signals", signalId);
      await updateDoc(sigRef, {
        reactions: increment(1)
      });
    } catch (err) {
      console.error("Failed to react", err);
    }
  };

  const handleReport = async (signalId: string) => {
    try {
      await addDoc(collection(db, "reports"), {
        itemId: signalId,
        type: "signal",
        reportedBy: user?.id,
        createdAt: serverTimestamp()
      });
      alert("Signal reported. Our moderation system will review it.");
    } catch (err) {
      console.error("Failed to report", err);
    }
  };

  if (!user) return <div className="p-4 flex items-center justify-center h-full">Loading Signals...</div>;

  if (activeSignalId) {
    const activeSignal = signals.find(s => s.id === activeSignalId);
    return (
      <div className="flex flex-col h-[calc(100vh-4rem)]">
        <div className="bg-black/80 backdrop-blur-md p-4 border-b border-zinc-800 flex justify-between items-center sticky top-0 z-10">
          <button
            onClick={() => setActiveSignalId(null)}
            className="text-xs text-zinc-400 hover:text-white transition-colors flex items-center gap-1"
          >
            ← Back
          </button>
          <h1 className="text-sm font-bold text-white glow-text">Thread</h1>
          <div className="w-10"></div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-6 no-scrollbar">
          {activeSignal && (
            <div className="bg-zinc-900/50 p-5 rounded-2xl border border-zinc-800">
              <div className="flex items-center gap-2 mb-3">
                <span className="font-semibold text-white">{activeSignal.authorName}</span>
                <span className={`text-[10px] px-2 py-0.5 rounded-full border ${
                  activeSignal.authorTag === 'Jinn' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' : 'bg-purple-500/10 text-purple-400 border-purple-500/20'
                }`}>
                  {activeSignal.authorTag}
                </span>
              </div>
              <p className="text-zinc-300 text-sm leading-relaxed mb-4">{activeSignal.text}</p>
            </div>
          )}

          <div className="space-y-4 pl-4 border-l-2 border-zinc-800">
            {replies.map(reply => (
              <div key={reply.id} className="bg-zinc-900/30 p-3 rounded-xl border border-zinc-800/50">
                <div className="flex items-center gap-2 mb-2">
                  <span className="font-semibold text-zinc-200 text-xs">{reply.authorName}</span>
                  <span className={`text-[8px] px-1.5 py-0.5 rounded-full border ${
                    reply.authorTag === 'Jinn' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' : 'bg-purple-500/10 text-purple-400 border-purple-500/20'
                  }`}>
                    {reply.authorTag}
                  </span>
                </div>
                <p className="text-zinc-300 text-sm">{reply.text}</p>
              </div>
            ))}
            {replies.length === 0 && (
              <div className="text-center text-zinc-600 py-4 text-xs">No replies yet.</div>
            )}
          </div>
        </div>

        <div className="p-4 bg-black border-t border-zinc-800">
          <form onSubmit={handleReply} className="flex gap-2">
            <input
              type="text"
              value={newReply}
              onChange={(e) => setNewReply(e.target.value)}
              placeholder="Write a reply..."
              className="flex-1 bg-zinc-900 border border-zinc-800 rounded-full px-4 py-2 text-sm text-white focus:outline-none focus:border-zinc-600 transition-colors"
            />
            <button
              type="submit"
              disabled={!newReply.trim()}
              className="bg-white text-black px-4 py-2 rounded-full text-sm font-semibold hover:bg-gray-200 transition-colors disabled:opacity-50"
            >
              Reply
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-[calc(100vh-4rem)] bg-black text-gray-200 p-4 pb-24">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white glow-text mb-2">Signals</h1>
        <p className="text-sm text-zinc-500">Broadcast to the void. (Limit 3/day)</p>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/50 text-red-400 p-3 rounded-lg mb-4 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handlePostSignal} className="mb-8">
        <textarea
          value={newSignal}
          onChange={(e) => setNewSignal(e.target.value)}
          placeholder="What's on your mind?"
          className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-4 text-sm text-white focus:outline-none focus:border-zinc-600 transition-colors resize-none h-24"
          maxLength={280}
        />
        <div className="flex justify-between items-center mt-2">
          <span className="text-xs text-zinc-600">{newSignal.length}/280</span>
          <button
            type="submit"
            disabled={isPosting || !newSignal.trim()}
            className="bg-white text-black px-6 py-2 rounded-full text-sm font-semibold hover:bg-gray-200 transition-colors disabled:opacity-50"
          >
            {isPosting ? "Broadcasting..." : "Broadcast"}
          </button>
        </div>
      </form>

      <div className="space-y-6">
        {signals.map((sig) => (
          <div key={sig.id} className="bg-zinc-900/50 p-5 rounded-2xl border border-zinc-800">
            <div className="flex items-center gap-2 mb-3">
              <span className="font-semibold text-white">{sig.authorName}</span>
              <span className={`text-[10px] px-2 py-0.5 rounded-full border ${
                sig.authorTag === 'Jinn' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' : 'bg-purple-500/10 text-purple-400 border-purple-500/20'
              }`}>
                {sig.authorTag}
              </span>
            </div>
            <p className="text-zinc-300 text-sm leading-relaxed mb-4">{sig.text}</p>
            <div className="flex items-center gap-6 pt-3 border-t border-zinc-800/50">
              <button
                onClick={() => handleReact(sig.id)}
                className="flex items-center gap-2 text-zinc-500 hover:text-white transition-colors"
              >
                <span className="text-sm">⚡</span>
                <span className="text-xs font-medium">{sig.reactions || 0}</span>
              </button>
              <button
                onClick={() => setActiveSignalId(sig.id)}
                className="flex items-center gap-2 text-zinc-500 hover:text-white transition-colors"
              >
                <span className="text-sm">💬</span>
                <span className="text-xs font-medium">{sig.repliesCount || 0} replies</span>
              </button>
              <div className="flex-1" />
              <button onClick={() => handleReport(sig.id)} className="text-[10px] text-zinc-600 hover:text-red-400 transition-colors">
                Report
              </button>
            </div>
          </div>
        ))}
        {signals.length === 0 && (
          <div className="text-center text-zinc-600 mt-10">No signals broadcasted yet.</div>
        )}
      </div>
    </div>
  );
}
