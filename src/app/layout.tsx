import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DocForge — AI Documentation Generator",
  description: "Generate professional documentation from code. README, API docs, JSDoc, and more.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" />
      </head>
      <body className="min-h-screen bg-[#0c0e14] text-slate-200 antialiased">{children}</body>
    </html>
  );
}
