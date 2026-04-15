"use client";

import { useAuthStore } from "@/store/authStore";
import { useRouter } from "next/navigation";

export default function Profile() {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const router = useRouter();

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  if (!user) return <div className="p-4 pb-20">Loading...</div>;

  return (
    <div className="p-4 pb-20 max-w-md mx-auto">
      <h1 className="text-2xl font-bold mb-6 glow-text text-white">Profile</h1>
      <div className="bg-zinc-900/50 p-6 rounded-2xl border border-zinc-800 space-y-4">
        <div>
          <label className="text-xs text-zinc-500 uppercase tracking-wider">Anonymous Name</label>
          <div className="text-xl font-semibold text-white">{user.anonymousName}</div>
        </div>
        <div>
          <label className="text-xs text-zinc-500 uppercase tracking-wider">Tag</label>
          <div className="text-md text-zinc-300">{user.genderTag}</div>
        </div>
        {user.isAdmin && (
          <div>
            <span className="bg-blue-500/20 text-blue-400 text-xs px-2 py-1 rounded-md border border-blue-500/30">
              Admin
            </span>
          </div>
        )}
        <div className="pt-6">
          <button
            onClick={handleLogout}
            className="w-full bg-red-500/10 text-red-500 font-semibold py-3 rounded-lg border border-red-500/20 hover:bg-red-500/20 transition-colors"
          >
            Leave Network
          </button>
        </div>
      </div>
    </div>
  );
}
