import WaitlistForm from "@/components/WaitlistForm";
import Image from "next/image";
import PawMark from "@/components/PawMark";
import StickerBadge from "@/components/StickerBadge";

// Landing page + waitlist. This is the page that will live on pawllo.app
// while the real app is being built.
export default function HomePage() {
  return (
    <>
      <section className="hero">
        <p className="eyebrow">
          <PawMark size={13} />
          Strictly for pets
        </p>
        <h1>Pets get the profile. Humans just hold the phone.</h1>
        <p className="tagline">
          Pawllo is the social network strictly for pets — join the waitlist
          and be there when it opens in your city.
        </p>
        <figure className="hero-photo">
              <Image src="https://images.unsplash.com/photo-1543466835-00a7907e9de1?q=80&w=1400&auto=format&fit=crop" alt="A happy dog smiling at the camera" width={1400} height={900} sizes="(max-width: 820px) 100vw, 820px" priority />
          <figcaption>
            <PawMark size={15} />
            Truffle &amp; Waffle are pets #1 and #2. Yours could be next.
          </figcaption>
        </figure>
        <div className="hero-stickers" aria-hidden="true">
          <StickerBadge rotate={-5} tone="coral">Pet #1 · Truffle</StickerBadge>
          <StickerBadge rotate={4} tone="amber">Pet #2 · Waffle</StickerBadge>
          <StickerBadge rotate={-3} tone="pink">LIVE playdates</StickerBadge>
        </div>
      </section>

      <WaitlistForm />

      <section className="wedges">
        <div className="card wedge-card">
          <div className="wedge-icon" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
          </div>
          <StickerBadge rotate={5} tone="teal">Wedge #1</StickerBadge>
          <h2>Missing-pet alerts</h2>
          <p>
            When a pet goes missing, neighbors nearby get alerted fast —
            with the pet&apos;s photo, microchip ID, and last-seen location.
            The fastest way home is the street it got lost on.
          </p>
        </div>
        <div className="card wedge-card">
          <div className="wedge-icon" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="m16 10 6-3v10l-6-3" />
              <rect x="2" y="6" width="14" height="12" rx="3" />
            </svg>
          </div>
          <StickerBadge rotate={-5} tone="pink">Wedge #2</StickerBadge>
          <h2>Live playdates</h2>
          <p>
            Don&apos;t have a pet? Video-call one while it plays, send it a
            toy, and treat it like your own. Owners and shelters earn from
            every call.
          </p>
        </div>
      </section>
    </>
  );
}
