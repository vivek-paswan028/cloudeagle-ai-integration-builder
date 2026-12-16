import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CloudEagle AI Integration Builder",
  description: "From API Documentation to Working Integrations — Without Writing Code.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 font-sans">
        {children}
      </body>
    </html>
  );
}
