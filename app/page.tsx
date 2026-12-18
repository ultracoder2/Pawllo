import WaitlistForm from "@/components/WaitlistForm";

// Landing page + waitlist. This is the page that will live on pawllo.app
// while the real app is being built.
export default function HomePage() {
  return (
    <>
      <section className="hero">
        <h1>Pets get the profile. Humans just hold the phone.</h1>
        <p className="tagline">
          Pawllo is the social network strictly for pets — join the waitlist
          and be there when it opens in your city.
        </p>
      </section>

      <WaitlistForm />

      <section className="wedges">
        <div className="card">
          <h2>🚨 Missing-pet alerts</h2>
          <p>
            When a pet goes missing, neighbors nearby get alerted fast —
            with the pet&apos;s photo, microchip ID, and last-seen location.
            The fastest way home is the street it got lost on.
          </p>
        </div>
        <div className="card">
          <h2>📹 Live playdates</h2>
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
