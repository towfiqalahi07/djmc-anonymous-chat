"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { hashPin } from "@/lib/crypto";

export default function Login() {
  const [identifier, setIdentifier] = useState(""); // roll or anonymous name
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const router = useRouter();
  const login = useAuthStore((state) => state.login);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      let rollToLookup = identifier;

      // Try searching by roll first (assuming roll is doc id)
      let userDocRef = doc(db, "users", rollToLookup);
      let userDoc = await getDoc(userDocRef);

      if (!userDoc.exists()) {
        // Fallback: check if it's an anonymous name
        const lowerUsername = identifier.trim().toLowerCase();
        const usernameDocRef = doc(db, "usernames", lowerUsername);
        const usernameDoc = await getDoc(usernameDocRef);

        if (usernameDoc.exists()) {
          rollToLookup = usernameDoc.data().roll;
          userDocRef = doc(db, "users", rollToLookup);
          userDoc = await getDoc(userDocRef);
        }
      }

      if (userDoc.exists()) {
        const userData = userDoc.data();
        const hashedPin = await hashPin(pin);

        if (userData.pinHash === hashedPin) {
          login({
            id: userData.id,
            roll: userData.roll,
            anonymousName: userData.anonymousName,
            genderTag: userData.genderTag as "Jinn" | "Pori",
            isAdmin: userData.isAdmin,
          });
          router.push("/stream");
        } else {
          setError("Incorrect PIN.");
        }
      } else {
        setError("User not found.");
      }
    } catch (err) {
      setError("An error occurred during login.");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-gray-200 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-zinc-900/50 p-8 rounded-2xl border border-zinc-800 shadow-xl shadow-black/50">
        <h1 className="text-3xl font-bold mb-6 text-center text-white glow-text">Login</h1>

        {error && (
          <div className="bg-red-500/10 border border-red-500/50 text-red-400 p-3 rounded-lg mb-4 text-sm text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm text-zinc-400 mb-1">Roll or Username</label>
            <input
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg p-3 text-white focus:outline-none focus:border-zinc-500 transition-colors"
              placeholder="e.g. 35001 or ShadowWhisper"
              required
            />
          </div>
          <div>
            <label className="block text-sm text-zinc-400 mb-1">4-Digit PIN</label>
            <input
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={4}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg p-3 text-white focus:outline-none focus:border-zinc-500 transition-colors"
              placeholder="0000"
              required
            />
          </div>
          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-white text-black font-semibold py-3 rounded-lg hover:bg-gray-200 transition-colors disabled:opacity-50"
          >
            {isLoading ? "Entering..." : "Enter"}
          </button>
          <div className="text-center mt-4">
            <button
              type="button"
              onClick={() => router.push('/onboarding')}
              className="text-sm text-zinc-500 hover:text-zinc-300"
            >
              Need to register? Onboarding
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
