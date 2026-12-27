import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms of Service — Pawllo",
  description: "The simple rules for using Pawllo.",
};

export default function TermsPage() {
  return (
    <div className="card legal-card">
      <h1>Terms of Service</h1>
      <p className="stub-note">Effective December 27, 2026</p>

      <p>
        Pawllo is a small pet social network run by Arun as a personal
        project (no company has been formed). By using Pawllo you agree to
        these terms. They are written plainly on purpose and may be updated
        as Pawllo grows; the effective date above will change when they do.
      </p>

      <h2>Your account</h2>
      <p>
        You sign in with Google or an email magic link. Keep access to your
        email/Google account secure — activity under your account is your
        responsibility. You must be at least 13 years old to use Pawllo.
      </p>

      <h2>Your content</h2>
      <p>
        Pet profiles, photos, posts, and comments you add are yours. By
        posting them on Pawllo you give Pawllo permission to display them in
        the app. Only post content you have the right to share, and do not
        post photos or personal information of other people without their
        permission.
      </p>

      <h2>Acceptable use</h2>
      <ul>
        <li>Be kind. No harassment, hate speech, or threats.</li>
        <li>No spam, scams, or misleading listings.</li>
        <li>
          No content that is illegal, or that promotes animal cruelty or
          neglect.
        </li>
        <li>Do not try to break, overload, or gain unauthorized access to Pawllo or other users&rsquo; accounts.</li>
      </ul>
      <p>
        We may remove content or terminate accounts that abuse these rules.
      </p>

      <h2>Missing-pet alerts</h2>
      <p>
        Only report a pet missing in good faith — your own pet, or one you
        are genuinely helping to find. Alerts are a community tool: Pawllo
        helps spread the word to nearby users, but there is no guarantee
        that a pet will be found or returned, and Pawllo is not responsible
        for interactions between users who connect through an alert. Always
        verify identity before handing over a pet or money, and meet in a
        safe public place.
      </p>

      <h2>Health reminders</h2>
      <p>
        Reminders are a convenience only and are not veterinary advice.
        Always follow your veterinarian&rsquo;s guidance for your pet&rsquo;s
        care.
      </p>

      <h2>The service</h2>
      <p>
        Pawllo is provided as-is, without warranties of any kind. It is a
        small project and may change, pause, or shut down. To the extent
        allowed by law, Pawllo and its operator are not liable for damages
        arising from your use of the service.
      </p>

      <h2>Privacy</h2>
      <p>
        How we handle data is described in our{" "}
        <Link href="/privacy">Privacy Policy</Link>.
      </p>

      <h2>Contact</h2>
      <p>
        Questions about these terms:{" "}
        <a href="mailto:asingireddy25@gmail.com">asingireddy25@gmail.com</a>.
      </p>
    </div>
  );
}
