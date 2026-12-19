import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SadhnaApp — Daily Spiritual Practice Tracker",
  description:
    "Track your daily Sadhana — chanting, reading, hearing, and seva — with counsellor guidance and automated reports.",
  manifest: "/manifest.json",
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/icon-192.png",
  },
  themeColor: "#ff6b0a",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="divine-bg min-h-screen antialiased">{children}</body>
    </html>
  );
}
