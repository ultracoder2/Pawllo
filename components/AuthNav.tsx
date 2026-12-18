"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

// Header nav that knows whether you're logged in. Server-rendered pages
// still enforce everything via RLS; this is just for showing the right
// links (My pets / Log out vs Log in).
export default function AuthNav() {
  const router = useRouter();
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) {
      setLoggedIn(false);
      return;
    }
    supabase.auth.getUser().then(({ data }) => setLoggedIn(!!data.user));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) =>
      setLoggedIn(!!session?.user)
    );
    return () => sub.subscription.unsubscribe();
  }, []);

  async function logOut() {
    const supabase = createClient();
    if (supabase) await supabase.auth.signOut();
    setLoggedIn(false);
    router.push("/");
    router.refresh();
  }

  if (loggedIn === null) {
    return (
      <nav>
        <Link href="/feed">Feed</Link>
        <Link href="/alerts">Alerts</Link>
      </nav>
    );
  }

  return (
    <nav>
      <Link href="/feed">Feed</Link>
      <Link href="/alerts">Alerts</Link>
      {loggedIn ? (
        <>
          <Link href="/my-pets">My pets</Link>
          <Link href="/reminders">Reminders</Link>
          <button type="button" className="nav-button" onClick={logOut}>
            Log out
          </button>
        </>
      ) : (
        <Link href="/login">Log in</Link>
      )}
    </nav>
  );
}
