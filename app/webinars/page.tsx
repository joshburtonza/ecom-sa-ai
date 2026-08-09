import type { Metadata } from "next";
import Image from "next/image";
import ProductNav from "../product-nav";

const SKOOL_URL = "https://www.skool.com/amalfi-skool-3671/about";
const WHATSAPP_URL =
  "https://wa.me/27812705358?text=Hey%2C%20when%20is%20the%20next%20EcomSA%20webinar%3F";

export const metadata: Metadata = {
  title: "ECOM SA Webinars | Watch the work happen live",
  description:
    "Live South African ecommerce workshops covering store builds, offers, Meta Ads and real operator questions.",
  alternates: { canonical: "/webinars" },
};

const agenda = [
  {
    number: "01",
    title: "Live store teardown",
    body: "We inspect the offer, mobile experience, trust, checkout and the leaks stopping traffic from becoming sales.",
  },
  {
    number: "02",
    title: "Numbers in plain English",
    body: "Bring the Meta Ads data. We separate the signal from the noise and show what to kill, fix or test next.",
  },
  {
    number: "03",
    title: "Open operator Q&A",
    body: "Ask the uncomfortable question while the team is live. No generic answer and no disappearing after the call.",
  },
];

export default function WebinarsPage() {
  return (
    <main className="webinar-page" id="top">
      <header className="site-header webinar-header">
        <a className="brand" href="/" aria-label="ECOM SA home">
          <Image
            src="/images/skool-source/ecom-sa-icon.jpg"
            alt=""
            width={36}
            height={36}
            priority
            unoptimized
          />
          <span>ECOM <b>SA</b></span>
        </a>
        <ProductNav current="webinars" />
        <a
          className="nav-cta"
          href={SKOOL_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          Join the community <span aria-hidden="true">↗</span>
        </a>
      </header>

      <section className="webinar-hero" aria-labelledby="webinar-title">
        <div className="hero-grid-lines" aria-hidden="true" />
        <div className="site-shell webinar-hero-layout">
          <div className="webinar-copy">
            <p className="eyebrow eyebrow-light">
              <span className="live-dot" /> Live ecommerce workshops for South Africa
            </p>
            <h1 id="webinar-title">
              See the work.<br />
              Ask the questions.<br />
              <span>Build live.</span>
            </h1>
            <p className="webinar-lead">
              Real stores. Real ad accounts. Real operator questions. The next
              session will be announced here and inside the ECOM SA community.
            </p>
            <div className="webinar-actions">
              <a
                className="button button-primary"
                href={SKOOL_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                Get webinar access <span aria-hidden="true">↗</span>
              </a>
              <a
                className="button button-secondary"
                href={WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                Ask about the next session <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>

          <aside className="webinar-docket" aria-label="Next webinar status">
            <div className="webinar-docket-top">
              <span>NEXT LIVE SESSION</span>
              <b>ECOM SA / ZA</b>
            </div>
            <div className="webinar-status">
              <span className="live-dot" />
              <div>
                <small>STATUS</small>
                <strong>DATE ANNOUNCEMENT PENDING</strong>
              </div>
            </div>
            <p>No fake countdown. When the room is confirmed, the real date and registration link go here.</p>
            <div className="webinar-docket-foot">
              <span>STORE</span><i />
              <span>ADS</span><i />
              <span>Q&amp;A</span>
            </div>
          </aside>
        </div>
      </section>

      <section className="webinar-agenda section-pad">
        <div className="site-shell">
          <div className="webinar-heading">
            <p className="eyebrow">What happens in the room</p>
            <h2>Not another polished presentation.</h2>
            <p>We open the work, follow the evidence and make the next decision in public.</p>
          </div>
          <div className="webinar-grid">
            {agenda.map((item) => (
              <article key={item.number}>
                <span>{item.number}</span>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
