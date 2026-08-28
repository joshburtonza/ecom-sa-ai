import Image from "next/image";
import ProductNav from "./product-nav";

const SKOOL_URL = "https://www.skool.com/amalfi-skool-3671/about";
const ECOM_TEAM_WHATSAPP =
  "https://wa.me/27812705358?text=Hey%2C%20I%20need%20to%20make%20money%2C%20Can%20EcomSA%20help%20me%3F";
const STUDENT_WHATSAPP =
  "https://wa.me/27718979280?text=Hey%2C%20Are%20you%20a%20student%2C%20%20I%20need%20to%20make%20money%2C%20Can%20EcomSA%20help%20me%3F";

const phases = [
  {
    number: "01",
    label: "DAYS 01–07",
    title: "Build your store with AI",
    body: "You use the guided prompts to shape the product maths, offer, copy, Shopify structure, payments and delivery.",
    outcome: "STORE LIVE",
  },
  {
    number: "02",
    label: "DAYS 08–14",
    title: "Pass the Launch Gate",
    body: "We inspect trust, margins, tracking, mobile checkout and the offer before you put money into traffic.",
    outcome: "READY TO LAUNCH",
  },
  {
    number: "03",
    label: "DAYS 15–21",
    title: "Read the numbers",
    body: "Bring the store and Meta Ads data into the room. We identify what to kill, fix or test next.",
    outcome: "FIRST-SALE TARGET",
  },
];

const membershipFeatures = [
  "The enforced 21-day path",
  "36 Build-the-Store AI prompts",
  "29-lesson Meta Ads Course",
  "Launch Gate store inspection",
  "Wednesday ad-account reviews",
  "PayFast, couriers and rand budgets",
  "Private South African operator community",
  "Cancel future billing through Skool",
];

function SkoolLink({
  className,
  children,
}: {
  className: string;
  children: React.ReactNode;
}) {
  return (
    <a
      className={className}
      href={SKOOL_URL}
      target="_blank"
      rel="noopener noreferrer"
    >
      {children}
    </a>
  );
}

function Arrow() {
  return <span aria-hidden="true">↗</span>;
}

export default function Home() {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "EducationalOccupationalProgram",
    name: "Ecom SA",
    description:
      "A 21-day AI-guided ecommerce build program and ongoing operator community for South Africans.",
    provider: { "@type": "Organization", name: "Ecom SA" },
    areaServed: "ZA",
    offers: {
      "@type": "Offer",
      priceCurrency: "USD",
      price: "45",
      description: "$45 per month / R750 per month",
      url: SKOOL_URL,
    },
  };

  return (
    <main className="concise-home" id="top">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <header className="site-header">
        <a className="brand" href="#top" aria-label="Ecom SA home">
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
        <ProductNav current="membership" />
        <SkoolLink className="nav-cta">
          Start my 21-day build <Arrow />
        </SkoolLink>
      </header>

      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-grid-lines" aria-hidden="true" />
        <div className="site-shell hero-layout">
          <div className="hero-copy">
            <p className="eyebrow eyebrow-light">
              <span className="live-dot" />
              <span className="desktop-hero-content">The AI ecommerce operating system for South Africa</span>
              <span className="mobile-hero-content">For South Africans starting ecommerce</span>
            </p>
            <h1 id="hero-title">
              <span className="desktop-hero-content">
                Can you make your first sale<br />
                in 7 days?<br />
                <span className="hero-accent">Yes.</span>
              </span>
              <span className="mobile-hero-content">
                You could make your<br />
                first online sale in <span className="hero-accent">7 days.</span>
              </span>
            </h1>
            <p className="hero-lead">
              <span className="desktop-hero-content">
                Will we guarantee it? No. We’ll give you an AI-guided build
                system and live operator support so you can take a legitimate
                shot. Then we work the numbers with you through the full 21-day build.
              </span>
              <span className="mobile-hero-content">
                We guide you step by step with AI tools, store checks and live
                help from real ecommerce operators.
              </span>
            </p>
            <div className="mobile-hero-facts" aria-label="Membership summary">
              <div><strong>R750</strong><span>per month</span></div>
              <div><strong>21 days</strong><span>guided build</span></div>
              <div><strong>Live help</strong><span>when you get stuck</span></div>
            </div>
            <p className="hero-registration">
              <span aria-hidden="true">✓</span>
              South Africa’s only CIPC-registered ecommerce community.
            </p>
          </div>

          <aside className="hero-video-card" aria-label="Watch the Ecom SA introduction">
            <div className="hero-video-frame">
              <video
                autoPlay
                muted
                loop
                playsInline
                controls
                preload="metadata"
                poster="/videos/ecom-sa-intro-poster.jpg"
                aria-label="Ecom SA introduction video"
              >
                <source src="/videos/ecom-sa-intro.mp4" type="video/mp4" />
                Your browser does not support embedded video.
              </video>
            </div>
            <div className="hero-video-meta">
              <p><span className="live-dot" /> WATCH BEFORE YOU JOIN</p>
              <div>
                <strong>A straight 3-minute introduction.</strong>
                <small>Unmute to hear the full story.</small>
              </div>
            </div>
          </aside>

          <div className="hero-conversion">
            <div className="hero-actions">
              <SkoolLink className="button button-primary">
                <span className="desktop-hero-content">Start my 21-day build</span>
                <span className="mobile-hero-content">Start with Ecom SA</span>
                <Arrow />
              </SkoolLink>
              <a className="button button-secondary desktop-hero-action" href="#choose">
                Choose my route <span aria-hidden="true">↓</span>
              </a>
              <a className="button button-secondary mobile-hero-action" href="/done-for-you">
                I want my store built for me <Arrow />
              </a>
            </div>
            <div className="hero-price">
              <div><strong>$45</strong><span>per month</span></div>
              <i />
              <div><strong>R750</strong><span>per month</span></div>
              <i />
              <p>Cancel future billing any time</p>
            </div>
            <details className="hero-contact-menu">
              <summary>Talk to someone real before you join <span aria-hidden="true">+</span></summary>
              <div>
                <a href="tel:+27812705358">Phone the owner <Arrow /></a>
                <a href={ECOM_TEAM_WHATSAPP} target="_blank" rel="noopener noreferrer">
                  WhatsApp the ECOM team <Arrow />
                </a>
                <a href={STUDENT_WHATSAPP} target="_blank" rel="noopener noreferrer">
                  Message a student <Arrow />
                </a>
              </div>
            </details>
          </div>
        </div>
        <div className="signal-rail">
          <div className="site-shell">
            <span>AI-GUIDED BUILD</span><i />
            <span>LIVE REVIEWS</span><i />
            <span>R750 / MONTH</span><i />
            <span>DONE4U OPTION</span><i />
            <span>BUILT FOR SA</span>
          </div>
        </div>
      </section>

      <section className="route-choice section-pad" id="choose">
        <div className="site-shell">
          <div className="route-choice-heading">
            <p className="eyebrow">One goal. Two honest routes.</p>
            <h2>Choose who does the technical build.</h2>
            <p>
              The destination is the same: a store you own and can operate.
              The difference is where the setup work sits.
            </p>
          </div>

          <div className="route-choice-grid">
            <article className="route-card route-card-membership">
              <div className="route-card-top"><span>ROUTE 01</span><b>MEMBERSHIP</b></div>
              <h3>You build it.<br />We guide you.</h3>
              <p>
                AI prompts, the 21-day operating path, inspections, Meta Ads
                training and live reviews for <strong>R750 / $45 per month.</strong>
              </p>
              <ul>
                <li>You own every decision</li>
                <li>We help you read what happens next</li>
              </ul>
              <SkoolLink className="button button-primary route-button">
                Start with ECOM SA <Arrow />
              </SkoolLink>
            </article>

            <article className="route-card route-card-done4u">
              <div className="route-card-top"><span>ROUTE 02 / OPTIONAL EXECUTION UPGRADE</span><b>DONE4U</b></div>
              <h3>They build it.<br />You own it.</h3>
              <p>
                Done4U is a separate optional execution service. A fulfilment
                team handles the technical Shopify build, checks it and transfers
                it to you from <strong>R1,999 once-off.</strong>
              </p>
              <ul>
                <li>Five-day delivery target</li>
                <li>Add ECOM SA afterwards to operate it</li>
              </ul>
              <a className="button route-button route-done4u-button" href="/done-for-you">
                Explore Done For You <Arrow />
              </a>
            </article>
          </div>
        </div>
      </section>

      <section className="compact-system section-pad" id="system">
        <div className="site-shell">
          <div className="compact-system-heading">
            <p className="eyebrow eyebrow-light">The 21-day operating mechanism</p>
            <h2>Know what happens next.</h2>
            <p>
              One guided sequence from blank page to a live store, then real
              numbers instead of guesswork. A finished store does not operate itself,
              so we stay for the decisions after launch.
            </p>
          </div>

          <div className="compact-system-layout">
            <div className="compact-phase-list">
              {phases.map((phase) => (
                <article key={phase.number}>
                  <span>{phase.number}</span>
                  <div>
                    <small>{phase.label}</small>
                    <h3>{phase.title}</h3>
                    <p>{phase.body}</p>
                  </div>
                  <b>{phase.outcome}</b>
                </article>
              ))}
            </div>

            <aside className="price-card compact-price-card">
              <div className="price-card-top"><span>ECOM SA MEMBERSHIP</span><b>MONTHLY</b></div>
              <p>Join the room. Start at day one.</p>
              <div className="price-pair">
                <div><small>USD</small><strong><sup>$</sup>45</strong></div>
                <i />
                <div><small>ZAR</small><strong><sup>R</sup>750</strong></div>
              </div>
              <span className="per-month">PER MONTH</span>
              <p className="first-month-note">
                <strong>Treat month one as a R750 test.</strong>
                If we do not give you enough value to stay, cancel before month
                two. The first month remains paid.
              </p>
              <SkoolLink className="button button-primary price-button">
                Join Ecom SA <Arrow />
              </SkoolLink>
              <ul>
                <li>Cancel future billing through Skool</li>
                <li>Digital access unlocks immediately</li>
                <li>No income or revenue guarantee</li>
                <li>Done4U remains a separate service</li>
              </ul>
              <p className="legal-line">
                Digital payments are non-refundable except where applicable consumer law requires otherwise.
              </p>
            </aside>
          </div>

          <div className="compact-detail-grid" aria-label="More ECOM SA details">
            <details>
              <summary><span>01</span>Why this is not another course <b aria-hidden="true">+</b></summary>
              <div>
                <h3>Yes, we make money when you join.</h3>
                <p>
                  We get judged again every month. If the tools, reviews and
                  community stop being useful, you can cancel future billing.
                  That keeps our incentives tied to your progress rather than a
                  once-off course sale.
                </p>
              </div>
            </details>
            <details>
              <summary><span>02</span>Everything included <b aria-hidden="true">+</b></summary>
              <div className="compact-feature-list">
                {membershipFeatures.map((feature) => <p key={feature}>{feature}</p>)}
              </div>
            </details>
            <details>
              <summary><span>03</span>Can I do this after work? <b aria-hidden="true">+</b></summary>
              <div>
                <h3>Plan for roughly 90 focused minutes a night.</h3>
                <p>
                  AI handles the blank page and repetitive drafting. You still
                  need to protect the time, make decisions and act on feedback.
                </p>
              </div>
            </details>
            <details>
              <summary><span>04</span>What makes this South African? <b aria-hidden="true">+</b></summary>
              <div>
                <h3>Local operations, not imported theatre.</h3>
                <p>
                  Rand budgets, PayFast, local couriers, mobile-first checkout
                  realities and South African operators are built into the room.
                </p>
              </div>
            </details>
          </div>
        </div>
      </section>

      <footer>
        <div className="site-shell footer-layout">
          <a className="brand" href="#top" aria-label="Ecom SA home">
            <Image src="/images/skool-source/ecom-sa-icon.jpg" alt="" width={32} height={32} unoptimized />
            <span>ECOM <b>SA</b></span>
          </a>
          <p>AI-guided ecommerce, built for South Africa.</p>
          <div className="footer-actions">
            <a href="/done-for-you">Done4U</a>
            <a href="/masterminds">Masterminds</a>
            <SkoolLink className="footer-link">Official Skool <Arrow /></SkoolLink>
          </div>
        </div>
      </footer>

      <div className="mobile-join">
        <div><strong>R750 / month</strong><span>21-day guided build</span></div>
        <SkoolLink className="mobile-join-link">Start now ↗</SkoolLink>
      </div>
    </main>
  );
}
