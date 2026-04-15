import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "DJMC 35",
  description: "Private anonymous network",
};

import ProtectedLayout from "@/components/layout/ProtectedLayout";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased bg-black`}>
      <body className="min-h-full flex flex-col text-gray-200">
        <ProtectedLayout>
          <main className="flex-1">{children}</main>
        </ProtectedLayout>
      </body>
    </html>
  );
}
