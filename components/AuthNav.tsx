"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Icon, type IconName } from "@/components/Icons";

// Header nav that knows whether you're logged in. Server-rendered pages
// still enforce everything via RLS; this is just for showing the right
// links (My pets / Log out vs Log in).
//
// Responsive: Feed / Alerts / My pets duplicate the mobile bottom nav, so
// they carry .nav-desktop-only (hidden ≤720px in globals.css). Log in/out
// and Reminders stay in the header on mobile — Reminders has no bottom-nav
// slot, so the header is its discoverable home when logged in.
export default function AuthNav() {
  const router = useRouter();
  const pathname = usePathname();
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);

  useEffect(() => {
    // Supabase is dynamically imported so its ~69KB gzip stays out of
    // every page's critical bundle (audit Dec 27, 2026); behavior is
    // identical, the nav just resolves a tick after first paint.
    let unsubscribe: (() => void) | undefined;
    let cancelled = false;
    import("@/lib/supabase/client").then(({ createClient }) => {
      if (cancelled) return;
      const supabase = createClient();
      if (!supabase) {
        setLoggedIn(false);
        return;
      }
      supabase.auth.getUser().then(({ data }) => {
        if (!cancelled) setLoggedIn(!!data.user);
      });
      const { data: sub } = supabase.auth.onAuthStateChange(
        (_event, session) => setLoggedIn(!!session?.user)
      );
      unsubscribe = () => sub.subscription.unsubscribe();
    });
    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, []);

  async function logOut() {
    const { createClient } = await import("@/lib/supabase/client");
    const supabase = createClient();
    if (supabase) await supabase.auth.signOut();
    setLoggedIn(false);
    router.push("/");
    router.refresh();
  }

  function navLink(href: string, label: string, icon: IconName, desktopOnly = false) {
    const active = pathname === href;
    const classes = [
      desktopOnly ? "nav-desktop-only" : "",
      active ? "active" : "",
    ]
      .filter(Boolean)
      .join(" ");
    return (
      <Link
        href={href}
        className={classes || undefined}
        aria-current={active ? "page" : undefined}
        aria-label={label}
        title={label}
      >
        <Icon name={icon} size={20} />
        <span className="nav-label">{label}</span>
      </Link>
    );
  }

  if (loggedIn === null) {
    return (
      <nav aria-label="Primary">
        {navLink("/feed", "Feed", "feed", true)}
        {navLink("/alerts", "Alerts", "bell", true)}
      </nav>
    );
  }

  return (
    <nav aria-label="Primary">
      {navLink("/feed", "Feed", "feed", true)}
      {navLink("/alerts", "Alerts", "bell", true)}
      {loggedIn ? (
        <>
          {navLink("/my-pets", "My pets", "paw", true)}
          {navLink("/reminders", "Reminders", "calendar")}
          <button
            type="button"
            className="nav-button"
            onClick={logOut}
            aria-label="Log out"
            title="Log out"
          >
            <Icon name="logout" size={20} />
            <span className="nav-label">Log out</span>
          </button>
        </>
      ) : (
        navLink("/login", "Log in", "login")
      )}
    </nav>
  );
}
