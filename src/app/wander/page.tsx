"use client";

import { useState, useEffect } from "react";
import { useAuthStore } from "@/store/authStore";
import {
  collection,
  query,
  where,
  getDocs,
  addDoc,
  updateDoc,
  doc,
  serverTimestamp,
  onSnapshot,
  orderBy
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { RiSendPlaneFill } from "react-icons/ri";

interface WanderMessage {
  id: string;
  text: string;
  senderId: string;
  createdAt: Date | null;
}

export default function Wander() {
  const user = useAuthStore((state) => state.user);
  const [isWandering, setIsWandering] = useState(false);
  const [matchId, setMatchId] = useState<string | null>(null);
  const [messages, setMessages] = useState<WanderMessage[]>([]);
  const [newMessage, setNewMessage] = useState("");

  useEffect(() => {
    if (!matchId) return;

    const q = query(
      collection(db, "wander_matches", matchId, "messages"),
      orderBy("createdAt", "asc")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs: WanderMessage[] = [];
      snapshot.forEach((doc) => {
        msgs.push({ id: doc.id, ...doc.data() } as WanderMessage);
      });
      setMessages(msgs);
    });

    return () => unsubscribe();
  }, [matchId]);

  const handleWander = async () => {
    if (!user) return;
    setIsWandering(true);

    try {
      // Look for a waiting user
      const q = query(collection(db, "wander_queue"), where("status", "==", "waiting"));
      const snapshot = await getDocs(q);

      let foundMatch = false;

      for (const docSnapshot of snapshot.docs) {
        const waitingUser = docSnapshot.data();
        if (waitingUser.userId !== user.id) {
          // Found someone else waiting!
          foundMatch = true;

          // Create a match
          const matchRef = await addDoc(collection(db, "wander_matches"), {
            users: [user.id, waitingUser.userId],
            tags: { [user.id]: user.genderTag, [waitingUser.userId]: waitingUser.userTag },
            createdAt: serverTimestamp(),
            status: "active"
          });

          setMatchId(matchRef.id);

          // Update the waiting user's doc to point to this match
          await updateDoc(doc(db, "wander_queue", docSnapshot.id), {
            status: "matched",
            matchId: matchRef.id
          });

          setIsWandering(false);
          break;
        }
      }

      if (!foundMatch) {
        // Nobody waiting, add self to queue
        const queueRef = await addDoc(collection(db, "wander_queue"), {
          userId: user.id,
          userTag: user.genderTag,
          status: "waiting",
          createdAt: serverTimestamp()
        });

        // Listen to this queue doc to see when we get matched
        const unsubscribe = onSnapshot(doc(db, "wander_queue", queueRef.id), (docSnapshot) => {
          const data = docSnapshot.data();
          if (data && data.status === "matched") {
            setMatchId(data.matchId);
            setIsWandering(false);

            // Fetch match details to get partner tag
            // Simplification: we might not know partner tag immediately unless we query the match
            // For MVP, we just say "You crossed paths..."
            unsubscribe();
          }
        });
      }

    } catch (err) {
      console.error("Wander error", err);
      setIsWandering(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !matchId || !user) return;

    const msg = newMessage.trim();
    setNewMessage("");

    await addDoc(collection(db, "wander_matches", matchId, "messages"), {
      text: msg,
      senderId: user.id,
      createdAt: serverTimestamp()
    });
  };

  const leaveChat = () => {
    // Ideally we should update match status to "ended" in DB
    setMatchId(null);
    setMessages([]);
  };

  if (!user) return <div className="p-4 flex items-center justify-center h-full">Connecting...</div>;

  if (matchId) {
    return (
      <div className="flex flex-col h-[calc(100vh-4rem)]">
        <div className="bg-black/80 backdrop-blur-md p-4 border-b border-zinc-800 flex justify-between items-center sticky top-0 z-10">
          <div>
            <h1 className="text-xl font-bold text-white glow-text">1v1</h1>
            <p className="text-xs text-zinc-500">You crossed paths with a user.</p>
          </div>
          <button
            onClick={leaveChat}
            className="text-xs text-red-400 bg-red-400/10 px-3 py-1.5 rounded-full hover:bg-red-400/20 transition-colors"
          >
            Leave
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar">
          {messages.map((msg) => {
            const isMe = msg.senderId === user.id;
            return (
              <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[75%] rounded-2xl px-4 py-2 text-sm ${
                  isMe
                    ? 'bg-zinc-800 text-white rounded-br-none'
                    : 'bg-zinc-900 border border-zinc-800 text-zinc-200 rounded-bl-none'
                }`}>
                  {msg.text}
                </div>
              </div>
            );
          })}
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-zinc-500 space-y-2">
              <span className="text-4xl">🌌</span>
              <p>Connection established. Say something.</p>
            </div>
          )}
        </div>

        <div className="p-4 bg-black border-t border-zinc-800">
          <form onSubmit={handleSendMessage} className="flex gap-2 items-center bg-zinc-900 border border-zinc-800 rounded-full pl-4 pr-1 py-1">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Whisper..."
              className="flex-1 bg-transparent text-sm text-white focus:outline-none placeholder:text-zinc-600"
            />
            <button
              type="submit"
              disabled={!newMessage.trim()}
              className="bg-white text-black p-2 rounded-full hover:bg-gray-200 transition-colors disabled:opacity-50"
            >
              <RiSendPlaneFill size={16} />
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-4rem)] p-4 text-center">
      <div className="max-w-xs w-full space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-white glow-text mb-2">Wander</h1>
          <p className="text-zinc-500 text-sm">Step into the void and see who you find. Connections are instant and ephemeral.</p>
        </div>

        <button
          onClick={handleWander}
          disabled={isWandering}
          className="relative group w-32 h-32 mx-auto rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center hover:border-zinc-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <div className={`absolute inset-0 rounded-full border-2 border-white/10 ${isWandering ? 'animate-ping' : 'group-hover:scale-110 transition-transform duration-500'}`}></div>
          <span className="text-white font-medium z-10">
            {isWandering ? 'Searching...' : 'Wander'}
          </span>
        </button>

        {isWandering && (
          <p className="text-xs text-zinc-500 animate-pulse">Looking for a path...</p>
        )}
      </div>
    </div>
  );
}
