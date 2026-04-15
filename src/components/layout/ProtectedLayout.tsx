"use client";

import { usePathname } from "next/navigation";
import BottomNav from "./BottomNav";

export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAuthPage = pathname === "/login" || pathname === "/onboarding" || pathname === "/";

  return (
    <>
      {children}
      {!isAuthPage && <BottomNav />}
    </>
  );
}
