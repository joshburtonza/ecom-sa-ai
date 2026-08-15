import type { Metadata } from "next";
import Image from "next/image";
import ProductNav from "../product-nav";

const SKOOL_URL = "https://www.skool.com/amalfi-skool-3671/about";
const WHATSAPP_URL =
  "https://wa.me/27812705358?text=Hey%2C%20when%20is%20the%20next%20EcomSA%20Mastermind%3F";
const MASTERMIND_URL = "/mastermind";

export const metadata: Metadata = {
  title: "ECOM SA Masterminds | Watch the work happen live",
  description:
    "Live South African ecommerce masterminds covering store builds, offers, Meta Ads and real operator questions. R399 a seat, booked online.",
  alternates: { canonical: "/masterminds" },
  openGraph: {
    title: "ECOM SA Masterminds | Watch the work happen live",
    description:
      "Live South African ecommerce masterminds covering store builds, offers, Meta Ads and real operator questions. R399 a seat, booked online.",
    url: "/masterminds",
    type: "website",
    locale: "en_ZA",
    siteName: "ECOM SA",
  },
  twitter: {
    card: "summary",
    title: "ECOM SA Masterminds | Watch the work happen live",
    description:
      "Live South African ecommerce masterminds covering store builds, offers, Meta Ads and real operator questions. R399 a seat, booked online.",
  },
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

export default function MastermindsPage() {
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
        <ProductNav current="masterminds" />
        <a
          className="nav-cta"
          href={MASTERMIND_URL}
        >
          Book your seat <span aria-hidden="true">→</span>
        </a>
      </header>

      <section className="webinar-hero" aria-labelledby="webinar-title">
        <div className="hero-grid-lines" aria-hidden="true" />
        <div className="site-shell webinar-hero-layout">
          <div className="webinar-copy">
            <p className="eyebrow eyebrow-light">
              <span className="live-dot" /> Live ecommerce masterminds for South Africa
            </p>
            <h1 id="webinar-title">
              See the work.<br />
              Ask the questions.<br />
              <span>Build live.</span>
            </h1>
            <p className="webinar-lead">
              Real stores. Real ad accounts. Real operator questions. Two hours
              live on Zoom, R399 a seat, and the next date with its booking page
              is one click away.
            </p>
            <div className="webinar-actions">
              <a className="button button-primary" href={MASTERMIND_URL}>
                Book the next Mastermind, R399 <span aria-hidden="true">→</span>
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

          <aside className="webinar-docket" aria-label="Next mastermind status">
            <div className="webinar-docket-top">
              <span>NEXT LIVE SESSION</span>
              <b>ECOM SA / ZA</b>
            </div>
            <div className="webinar-status">
              <span className="live-dot" />
              <div>
                <small>STATUS</small>
                <strong>DATE AND SEATS ON THE BOOKING PAGE</strong>
              </div>
            </div>
            <p>
              No fake countdown here. The real date, the real seat count and the
              booking itself live on the{" "}
              <a href={MASTERMIND_URL}>Mastermind page</a>.
            </p>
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
          <div className="webinar-actions" style={{ marginTop: "2.4rem" }}>
            <a className="button button-primary" href={MASTERMIND_URL}>
              Take a seat at the next one <span aria-hidden="true">→</span>
            </a>
            <a
              className="button button-secondary"
              href={SKOOL_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              Or join the community first <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}
