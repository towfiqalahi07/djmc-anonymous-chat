"use client";

import { useState, useEffect } from "react";
import { useAuthStore } from "@/store/authStore";
import {
  collection,
  query,
  onSnapshot,
  addDoc,
  serverTimestamp,
  orderBy
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { filterMessage } from "@/lib/moderation/wordFilter";
import { useRef } from "react";

interface Room {
  id: string;
  name: string;
  description: string;
  createdAt: Date | null;
  createdBy: string;
}

interface RoomMessage {
  id: string;
  text: string;
  authorName: string;
  authorTag: "Jinn" | "Pori";
  createdAt: Date | null;
}

function RoomChat({ room, onLeave, user }: { room: Room, onLeave: () => void, user: { id: string; anonymousName: string; genderTag: "Jinn" | "Pori" } }) {
  const [messages, setMessages] = useState<RoomMessage[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!room) return;
    const q = query(collection(db, "rooms", room.id, "messages"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs: RoomMessage[] = [];
      snapshot.forEach((doc) => {
        msgs.push({ id: doc.id, ...doc.data() } as RoomMessage);
      });
      setMessages(msgs.reverse());
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
    });
    return () => unsubscribe();
  }, [room]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    try {
      await addDoc(collection(db, "rooms", room.id, "messages"), {
        text: filterMessage(newMessage.trim()),
        authorName: user.anonymousName,
        authorTag: user.genderTag,
        authorId: user.id,
        createdAt: serverTimestamp()
      });
      setNewMessage("");
    } catch (err) {
      console.error("Failed to send", err);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)]">
      <div className="bg-black/80 backdrop-blur-md p-4 border-b border-zinc-800 flex justify-between items-center sticky top-0 z-10">
        <div>
          <h1 className="text-xl font-bold text-white glow-text">{room?.name}</h1>
          <p className="text-xs text-zinc-500">{room?.description}</p>
        </div>
        <button
          onClick={onLeave}
          className="text-xs text-zinc-400 hover:text-white transition-colors"
        >
          Leave Room
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar">
        {messages.map((msg) => (
          <div key={msg.id} className="bg-zinc-900/40 p-3 rounded-xl border border-zinc-800/50">
            <div className="flex items-center gap-2 mb-1">
              <span className="font-semibold text-zinc-200 text-sm">{msg.authorName}</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full border ${
                msg.authorTag === 'Jinn' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' : 'bg-purple-500/10 text-purple-400 border-purple-500/20'
              }`}>
                {msg.authorTag}
              </span>
            </div>
            <p className="text-zinc-300 text-sm leading-relaxed whitespace-pre-wrap">{msg.text}</p>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <div className="p-4 bg-black border-t border-zinc-800">
        <form onSubmit={handleSend} className="flex gap-2">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Message room..."
            className="flex-1 bg-zinc-900 border border-zinc-800 rounded-full px-4 py-2 text-sm text-white focus:outline-none focus:border-zinc-600 transition-colors"
          />
          <button
            type="submit"
            disabled={!newMessage.trim()}
            className="bg-white text-black px-4 py-2 rounded-full text-sm font-semibold hover:bg-gray-200 transition-colors disabled:opacity-50"
          >
            Send
          </button>
        </form>
      </div>
    </div>
  );
}

export default function Rooms() {
  const user = useAuthStore((state) => state.user);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [newRoomName, setNewRoomName] = useState("");
  const [newRoomDesc, setNewRoomDesc] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);

  useEffect(() => {
    const q = query(collection(db, "rooms"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const rm: Room[] = [];
      snapshot.forEach((doc) => {
        rm.push({ id: doc.id, ...doc.data() } as Room);
      });
      setRooms(rm);
    });

    return () => unsubscribe();
  }, []);

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoomName.trim() || !user || !user.isAdmin) return;

    try {
      setIsCreating(true);
      await addDoc(collection(db, "rooms"), {
        name: newRoomName.trim(),
        description: newRoomDesc.trim(),
        createdBy: user.id,
        createdAt: serverTimestamp()
      });
      setNewRoomName("");
      setNewRoomDesc("");
    } catch (err) {
      console.error("Failed to create room", err);
    } finally {
      setIsCreating(false);
    }
  };

  if (!user) return <div className="p-4 flex items-center justify-center h-full">Loading Rooms...</div>;

  if (activeRoomId) {
    const activeRoom = rooms.find(r => r.id === activeRoomId);
    if (activeRoom) {
      return (
        <RoomChat
          room={activeRoom}
          onLeave={() => setActiveRoomId(null)}
          user={user}
        />
      );
    }
  }

  return (
    <div className="flex flex-col min-h-[calc(100vh-4rem)] bg-black text-gray-200 p-4 pb-24">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white glow-text mb-2">Rooms</h1>
        <p className="text-sm text-zinc-500">Isolated spaces. Created by admins.</p>
      </div>

      {user.isAdmin && (
        <form onSubmit={handleCreateRoom} className="mb-8 bg-zinc-900/50 p-4 rounded-xl border border-zinc-800">
          <h2 className="text-sm font-semibold text-white mb-3">Create Room (Admin)</h2>
          <div className="space-y-3">
            <input
              type="text"
              value={newRoomName}
              onChange={(e) => setNewRoomName(e.target.value)}
              placeholder="Room Name"
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-zinc-500"
              required
            />
            <input
              type="text"
              value={newRoomDesc}
              onChange={(e) => setNewRoomDesc(e.target.value)}
              placeholder="Short description"
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-zinc-500"
            />
            <button
              type="submit"
              disabled={isCreating || !newRoomName.trim()}
              className="w-full bg-white text-black py-2 rounded-lg text-sm font-semibold hover:bg-gray-200 transition-colors disabled:opacity-50"
            >
              {isCreating ? "Creating..." : "Create Room"}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {rooms.map((room) => (
          <div
            key={room.id}
            onClick={() => setActiveRoomId(room.id)}
            className="bg-zinc-900/40 p-4 rounded-xl border border-zinc-800 hover:border-zinc-600 transition-colors cursor-pointer group"
          >
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-semibold text-white group-hover:glow-text transition-all">{room.name}</h3>
                <p className="text-sm text-zinc-400 mt-1">{room.description}</p>
              </div>
              <span className="text-xs text-zinc-600 bg-zinc-800/50 px-2 py-1 rounded-md">Join</span>
            </div>
          </div>
        ))}
        {rooms.length === 0 && (
          <div className="text-center text-zinc-600 mt-10">No rooms available.</div>
        )}
      </div>
    </div>
  );
}
