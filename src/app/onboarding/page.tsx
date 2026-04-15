"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { verifyUser } from "@/lib/verification";
import { useAuthStore } from "@/store/authStore";
import { doc, setDoc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { hashPin } from "@/lib/crypto";

export default function Onboarding() {
  const [step, setStep] = useState(1);
  const [roll, setRoll] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [verifiedStudent, setVerifiedStudent] = useState<{ roll: string; name: string; gender: string } | null>(null);

  const [anonymousName, setAnonymousName] = useState("");
  const [pin, setPin] = useState("");

  const router = useRouter();
  const login = useAuthStore((state) => state.login);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    // Check if user already exists
    const userDocRef = doc(db, "users", roll);
    try {
      const userDoc = await getDoc(userDocRef);
      if (userDoc.exists()) {
        setError("This roll is already registered. Please go to Login.");
        return;
      }
    } catch (err) {
      console.error("Error checking user existence:", err);
    }

    const student = verifyUser(roll, name);

    if (student) {
      setVerifiedStudent(student);
      setStep(2);
    } else {
      setError("Verification failed. Please check your roll number and name.");
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pin.length !== 4) {
      setError("PIN must be exactly 4 digits.");
      return;
    }
    if (!anonymousName.trim()) {
      setError("Please choose an anonymous name.");
      return;
    }

    try {
      const lowerUsername = anonymousName.trim().toLowerCase();
      // Check if anonymous name is already taken securely via usernames collection
      const usernameDocRef = doc(db, "usernames", lowerUsername);
      const usernameDoc = await getDoc(usernameDocRef);
      if (usernameDoc.exists()) {
        setError("This anonymous name is already taken.");
        return;
      }

      const genderTag = verifiedStudent?.gender === "male" ? "Jinn" : "Pori";
      const isAdmin = roll === "admin"; // Basic admin logic
      const hashedPin = await hashPin(pin);

      const userData = {
        id: roll,
        roll,
        anonymousName: anonymousName.trim(),
        genderTag,
        pinHash: hashedPin,
        isAdmin,
        createdAt: new Date().toISOString(),
      };

      // Create mapping first
      await setDoc(usernameDocRef, { roll });
      await setDoc(doc(db, "users", roll), userData);

      login({
        id: roll,
        roll,
        anonymousName: userData.anonymousName,
        genderTag: userData.genderTag as "Jinn" | "Pori",
        isAdmin,
      });

      router.push("/stream");
    } catch (err) {
      setError("Failed to register. Please try again.");
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen bg-black text-gray-200 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-zinc-900/50 p-8 rounded-2xl border border-zinc-800 shadow-xl shadow-black/50">
        <h1 className="text-3xl font-bold mb-6 text-center text-white glow-text">DJMC 35</h1>

        {error && (
          <div className="bg-red-500/10 border border-red-500/50 text-red-400 p-3 rounded-lg mb-4 text-sm text-center">
            {error}
          </div>
        )}

        {step === 1 ? (
          <form onSubmit={handleVerify} className="space-y-4">
            <div>
              <label className="block text-sm text-zinc-400 mb-1">Roll Number</label>
              <input
                type="text"
                value={roll}
                onChange={(e) => setRoll(e.target.value)}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg p-3 text-white focus:outline-none focus:border-zinc-500 transition-colors"
                placeholder="e.g. 35001"
                required
              />
            </div>
            <div>
              <label className="block text-sm text-zinc-400 mb-1">Real Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg p-3 text-white focus:outline-none focus:border-zinc-500 transition-colors"
                placeholder="As per dataset"
                required
              />
            </div>
            <button
              type="submit"
              className="w-full bg-white text-black font-semibold py-3 rounded-lg hover:bg-gray-200 transition-colors"
            >
              Verify Identity
            </button>
            <div className="text-center mt-4">
              <button
                type="button"
                onClick={() => router.push('/login')}
                className="text-sm text-zinc-500 hover:text-zinc-300"
              >
                Already have an account? Log in
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="space-y-4">
            <div className="text-center mb-6">
              <p className="text-sm text-green-400 font-medium bg-green-400/10 inline-block px-3 py-1 rounded-full">
                Identity Verified
              </p>
            </div>
            <div>
              <label className="block text-sm text-zinc-400 mb-1">Choose Anonymous Name</label>
              <input
                type="text"
                value={anonymousName}
                onChange={(e) => setAnonymousName(e.target.value)}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg p-3 text-white focus:outline-none focus:border-zinc-500 transition-colors"
                placeholder="e.g. ShadowWhisper"
                required
                maxLength={20}
              />
            </div>
            <div>
              <label className="block text-sm text-zinc-400 mb-1">Create 4-Digit PIN</label>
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
              className="w-full bg-white text-black font-semibold py-3 rounded-lg hover:bg-gray-200 transition-colors"
            >
              Enter the Network
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
