import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy — Pawllo",
  description: "How Pawllo handles your data, in plain language.",
};

export default function PrivacyPage() {
  return (
    <div className="card legal-card">
      <h1>Privacy Policy</h1>
      <p className="stub-note">Effective December 27, 2026</p>

      <p>
        Pawllo is a small pet social network run by Arun as a personal
        project (no company has been formed). This policy explains, in plain
        language, what data Pawllo collects and why. It is a starting policy
        and may be updated as Pawllo grows; the effective date above will
        change when it does.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>
          <strong>Account info:</strong> your email address and display name.
          You sign in with Google or an email magic link — Pawllo never sees
          or stores a password. If you use Google sign-in, Google shares
          your name, email address, and profile picture with us.
        </li>
        <li>
          <strong>Pet profiles and posts:</strong> pet names, species, breed,
          city, bio, photos you upload, posts, likes, comments, and follows.
          These are visible to other Pawllo users — that is the point of the
          app.
        </li>
        <li>
          <strong>Missing-pet alerts:</strong> the city/area where your pet
          was last seen, an optional approximate location, description, and
          the contact phone/email you choose to add. Approximate location is
          rounded to about 1 km before it is stored — Pawllo never stores
          your exact address or precise GPS coordinates. Your contact info
          is <em>not</em> shown publicly; it is only revealed when another
          user taps &ldquo;I spotted this pet&rdquo; on your alert.
        </li>
        <li>
          <strong>Push notifications (opt-in only):</strong> if you turn on
          neighborhood alerts, we store your notification subscription, the
          city or approximate location you chose, and your alert radius, so
          we can notify you about missing pets nearby. You can turn this off
          at any time, which deletes the subscription.
        </li>
        <li>
          <strong>Health reminders:</strong> reminders you create for your
          pets (vaccinations, medication, and similar). These are private to
          your account.
        </li>
        <li>
          <strong>Waitlist:</strong> if you joined the waitlist, your email
          address.
        </li>
      </ul>

      <h2>How we use it</h2>
      <p>
        Only to run Pawllo: showing pet profiles and posts, matching
        missing-pet alerts to nearby users, sending notifications you opted
        into, and signing you in. We do not sell your personal data, and
        Pawllo currently shows no ads and uses no advertising trackers.
      </p>

      <h2>Services we rely on</h2>
      <ul>
        <li>
          <strong>Supabase</strong> — authentication (including Google
          sign-in and email magic links), database, and photo storage.
        </li>
        <li>
          <strong>Vercel</strong> — hosting the Pawllo website.
        </li>
        <li>
          <strong>OpenStreetMap Nominatim</strong> — turning an approximate
          location into a city name. Only the rounded coordinates are sent.
        </li>
        <li>
          <strong>Google</strong> — only if you choose Google sign-in, under
          Google&rsquo;s own privacy policy.
        </li>
      </ul>

      <h2>Your choices</h2>
      <ul>
        <li>You can edit or delete your pet profiles and posts in the app.</li>
        <li>
          You can turn off push notifications at any time in the alerts
          page.
        </li>
        <li>
          To delete your account and its data, email us at{" "}
          <a href="mailto:asingireddy25@gmail.com">
            asingireddy25@gmail.com
          </a>{" "}
          and we will delete it.
        </li>
      </ul>

      <h2>Children</h2>
      <p>
        Pawllo is not directed at children under 13, and we do not knowingly
        collect their data.
      </p>

      <h2>Contact</h2>
      <p>
        Questions about privacy:{" "}
        <a href="mailto:asingireddy25@gmail.com">asingireddy25@gmail.com</a>.
        See also our <Link href="/terms">Terms of Service</Link>.
      </p>
    </div>
  );
}
