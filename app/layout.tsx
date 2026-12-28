import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Baloo_2, Nunito } from "next/font/google";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
import InstallPrompt from "@/components/InstallPrompt";
import AuthNav from "@/components/AuthNav";
import MobileNav from "@/components/MobileNav";
import PawMark from "@/components/PawMark";
import "./globals.css";

const nunito = Nunito({ subsets: ["latin"], variable: "--font-nunito" });
const baloo = Baloo_2({ subsets: ["latin"], variable: "--font-baloo" });

export const metadata: Metadata = {
  title: "Pawllo — the social network strictly for pets",
  description:
    "Pets get the profile. Humans just hold the phone. Pet profiles, neighborhood missing-pet alerts, and live playdate calls for people who don't have a pet.",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fff7ec" },
    { media: "(prefers-color-scheme: dark)", color: "#171512" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${nunito.variable} ${baloo.variable}`}>
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <header className="site-header">
          <Link href="/" className="logo">
            <PawMark size={24} />
            Pawllo
          </Link>
          <AuthNav />
        </header>
        <main id="main">{children}</main>
        <footer className="site-footer">
          <PawMark size={15} />
          <span>
            Pawllo · pawllo.app · Truffle &amp; Waffle approved ·{" "}
            <Link href="/privacy">Privacy</Link> ·{" "}
            <Link href="/terms">Terms</Link>
          </span>
        </footer>
        <MobileNav />
        <InstallPrompt />
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
