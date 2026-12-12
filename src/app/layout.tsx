import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { store } from "@/lib/store";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"], axes: ["opsz"] });

// Title and description come from the editable copy, so Admin changes reach the browser tab.
export function generateMetadata(): Metadata {
  const meta = (store.copy() as { meta?: { title?: string; description?: string } }).meta;
  return {
    title: meta?.title ?? "Orbit: circular exchange where nobody asks a favour",
    description: meta?.description ?? "Orbit finds closed circles of 3 to 5 people where everyone gives something and receives something.",
  };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} h-full`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
