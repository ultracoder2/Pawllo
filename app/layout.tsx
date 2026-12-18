import type { Metadata, Viewport } from "next";
import Link from "next/link";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pawllo — the social network strictly for pets",
  description:
    "Pets get the profile. Humans just hold the phone. Pet profiles, neighborhood missing-pet alerts, and live playdate calls for people who don't have a pet.",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#1d6f4a",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <header className="site-header">
          <Link href="/" className="logo">
            🐾 Pawllo
          </Link>
          <nav>
            <Link href="/feed">Feed</Link>
            <Link href="/alerts">Alerts</Link>
            <Link href="/login">Log in</Link>
          </nav>
        </header>
        <main>{children}</main>
        <footer className="site-footer">
          Pawllo · pawllo.app · Truffle &amp; Waffle approved
        </footer>
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
