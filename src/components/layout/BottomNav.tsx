"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  RiMessage3Line,
  RiPulseLine,
  RiCompass3Line,
  RiBuilding2Line,
  RiUser3Line
} from "react-icons/ri";

export default function BottomNav() {
  const pathname = usePathname();

  const navItems = [
    { name: "Stream", path: "/stream", icon: RiMessage3Line },
    { name: "Signals", path: "/signals", icon: RiPulseLine },
    { name: "Wander", path: "/wander", icon: RiCompass3Line },
    { name: "Rooms", path: "/rooms", icon: RiBuilding2Line },
    { name: "Profile", path: "/profile", icon: RiUser3Line },
  ];

  return (
    <nav className="fixed bottom-0 left-0 w-full bg-black/80 backdrop-blur-md border-t border-zinc-800 z-50">
      <div className="flex justify-around items-center h-16 max-w-md mx-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname.startsWith(item.path);

          return (
            <Link
              key={item.name}
              href={item.path}
              className={`flex flex-col items-center justify-center w-full h-full transition-colors ${
                isActive ? "text-white glow-text" : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              <Icon size={24} className={isActive ? "drop-shadow-[0_0_8px_rgba(255,255,255,0.5)]" : ""} />
              <span className="text-[10px] mt-1 font-medium">{item.name}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
