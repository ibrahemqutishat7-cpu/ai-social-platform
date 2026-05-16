import "./globals.css";
import type { Metadata, Viewport } from "next";
import { Providers } from "@/components/providers";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: { default: "SociAI — AI-powered social platform", template: "%s · SociAI" },
  description:
    "SociAI is a modern social network with built-in AI assistance — write, rewrite, summarize and moderate, in real time.",
  keywords: ["social network", "AI", "Next.js", "Supabase", "Groq", "Threads", "Instagram"],
  openGraph: {
    title: "SociAI",
    description: "AI-powered social network — built for modern creators.",
    type: "website"
  },
  twitter: { card: "summary_large_image", title: "SociAI" },
  icons: { icon: "/favicon.svg" }
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0c14" }
  ],
  width: "device-width",
  initialScale: 1
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans antialiased min-h-screen">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
