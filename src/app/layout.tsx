import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Sidebar from "@/components/layout/Sidebar";
import BottomNav from "@/components/layout/BottomNav";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Money Tracker AI",
  description: "Personal finance app powered by AI",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased flex h-[100dvh] overflow-hidden bg-background`}
      >
        <Sidebar />
        <main className="flex-1 overflow-y-auto pb-16 md:pb-0 relative">
          <div className="mx-auto w-full max-w-5xl p-4 md:p-6 lg:p-8">
            {children}
          </div>
        </main>
        <BottomNav />
      </body>
    </html>
  );
}
