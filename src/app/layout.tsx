import type { Metadata, Viewport } from "next";
import "@fontsource-variable/bodoni-moda";
import "@fontsource-variable/source-sans-3";
import "@/styles/themes.css";
import "./globals.css";

// Generic metadata only: no names, personal content, or hint of what is inside before login.
export const metadata: Metadata = {
  title: "For you",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#142235",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // The recipient's theme will come from server-side settings (Phase 2+).
  // forest-gold is only a placeholder default, not the approved colour.
  return (
    <html lang="en" data-theme="forest-gold">
      <body>{children}</body>
    </html>
  );
}
