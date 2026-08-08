import Image from "next/image";

const SKOOL_URL = "https://www.skool.com/amalfi-skool-3671/about";
const ECOM_TEAM_WHATSAPP =
  "https://wa.me/27812705358?text=Hey%2C%20I%20need%20to%20make%20money%2C%20Can%20EcomSA%20help%20me%3F";
const STUDENT_WHATSAPP =
  "https://wa.me/27718979280?text=Hey%2C%20Are%20you%20a%20student%2C%20%20I%20need%20to%20make%20money%2C%20Can%20EcomSA%20help%20me%3F";

const recognition = [
  {
    number: "01",
    title: "The course was a Google Drive folder.",
    body: "The information was technically there. The person who sold it disappeared the moment your store did not convert.",
  },
  {
    number: "02",
    title: "The community died in a month.",
    body: "A launch-week flood of introductions, then silence when you needed someone to look at the actual problem.",
  },
  {
    number: "03",
    title: "The mentor said, ‘keep testing.’",
    body: "Nobody opened your store, your offer or your ad account. Generic advice was easier than doing the work with you.",
  },
  {
    number: "04",
    title: "The store went live to the sound of nothing.",
    body: "You spent more money driving traffic to a setup nobody inspected, then got told to go back and watch the videos again.",
  },
];

const weeks = [
  {
    label: "WEEK 01",
    title: "AI builds your store",
    body: "Paste the Build-the-Store prompts into Claude or ChatGPT. Product maths, positioning, copy, Shopify structure, payments and delivery get handled in one guided sequence.",
    outcome: "STORE LIVE BY SUNDAY",
  },
  {
    label: "WEEK 02",
    title: "Pass the Launch Gate",
    body: "Before one rand goes into ads, we inspect the pixel, payment flow, offer, margins, trust and mobile checkout. Nothing switches on until the avoidable leaks are fixed.",
    outcome: "APPROVED TO LAUNCH",
  },
  {
    label: "WEEK 03",
    title: "Chase the first sale",
    body: "Monday targets. Wednesday account reviews. Friday receipts. We read your actual numbers in plain language and tell you what to kill, scale or fix next.",
    outcome: "FIRST-SALE TARGET: 21 DAYS",
  },
];

const offerItems = [
  "The enforced 21-day path",
  "36 Build-the-Store AI prompts",
  "29-lesson Meta Ads Course",
  "Launch Gate store inspection",
  "The working Prompt Vault",
  "The Content Engine",
  "Monday targets and Friday receipts",
  "Wednesday ad-account reviews",
  "PayFast, couriers and rand budgets",
  "Private operator community",
];

const faqs = [
  {
    question: "How is this different from the course that burnt me?",
    answer:
      "They sold you lessons and wished you luck. We put a deadline around the work, inspect your setup before ads go live and review your actual store and ad account every week. The classroom is only one part of the room.",
  },
  {
    question: "I work full time. Do I have enough time?",
    answer:
      "The program is designed around roughly 90 focused minutes a night. AI handles the blank page and repetitive drafting, while the cadence gives you the next single action. You still need to protect the time and do the work.",
  },
  {
    question: "What if I do not make a sale in 21 days?",
    answer:
      "There are no income guarantees. The 21 days is a target and operating deadline, not a promise of revenue. If you do not sell, you bring the evidence into the Wednesday review so we can identify the next constraint instead of leaving you to guess alone.",
  },
  {
    question: "Why should I trust you over the last course?",
    answer:
      "Do not trust claims. Inspect the operating model. Current store decisions, winning days and losing days are broken down in the classroom. You can cancel future billing without a phone call, which means we have to keep earning the right to stay on your bank statement.",
  },
  {
    question: "Why are payments non-refundable?",
    answer:
      "Access to the digital classroom and copyable resources unlocks when you join. Payments are therefore non-refundable except where applicable consumer law requires otherwise. You can cancel future billing at any time through Skool.",
  },
  {
    question: "I am not technical. Can I still do this?",
    answer:
      "Yes. The setup path assumes no coding experience. If you can follow a checklist, copy and paste, make decisions and act on feedback, you have the technical foundation required.",
  },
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
      "A 21-day AI-powered ecommerce build program and ongoing operator community for South Africans.",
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
    <main id="top">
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
        <nav className="desktop-nav" aria-label="Main navigation">
          <a href="#truth">The truth</a>
          <a href="#system">The 21 days</a>
          <a href="#ai">AI advantage</a>
          <a href="#pricing">Membership</a>
          <a href="/done-for-you">Done For You</a>
        </nav>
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
              The AI ecommerce operating system for South Africa
            </p>
            <h1 id="hero-title">
              Can you make your first sale<br />
              in 7 days?<br />
              <span>Yes.</span>
            </h1>
            <p className="hero-lead">
              Will we guarantee it? No. We’ll give you the store-building AI,
              system and live operator support to take a legitimate shot. Then
              we work the numbers with you for the full 21-day build.
            </p>
            <div className="hero-actions">
              <SkoolLink className="button button-primary">
                Start my 21-day build <Arrow />
              </SkoolLink>
              <a className="button button-secondary" href="#system">
                See how it works <span aria-hidden="true">↓</span>
              </a>
            </div>
            <div className="hero-price">
              <div><strong>$45</strong><span>per month</span></div>
              <i />
              <div><strong>R750</strong><span>per month</span></div>
              <i />
              <p>Cancel future billing any time</p>
            </div>
          </div>

          <aside className="receipt-card" aria-label="What course buyers were promised and what arrived">
            <div className="receipt-top">
              <span>THE COURSE RECEIPT</span>
              <b>SA / 2026</b>
            </div>
            <div className="receipt-row">
              <div><small>PROMISED</small><strong>Pre-built store</strong></div>
              <span>→</span>
              <div><small>ARRIVED</small><strong>Recycled template</strong></div>
            </div>
            <div className="receipt-row">
              <div><small>PROMISED</small><strong>Private suppliers</strong></div>
              <span>→</span>
              <div><small>ARRIVED</small><strong>AliExpress links</strong></div>
            </div>
            <div className="receipt-row">
              <div><small>PROMISED</small><strong>Done-for-you ads</strong></div>
              <span>→</span>
              <div><small>ARRIVED</small><strong>“Boost this post”</strong></div>
            </div>
            <div className="receipt-total">
              <span>TOTAL SALES</span>
              <strong>R0</strong>
            </div>
            <div className="receipt-stamp">NOT GOOD ENOUGH</div>
            <p>We built Ecom SA for the rest.</p>
          </aside>
        </div>
        <div className="signal-rail">
          <div className="site-shell">
            <span>36 STORE PROMPTS</span><i />
            <span>LAUNCH GATE</span><i />
            <span>29 META LESSONS</span><i />
            <span>WEDNESDAY REVIEWS</span><i />
            <span>SA OPERATORS</span>
          </div>
        </div>
      </section>

      <section className="contact-proof" aria-labelledby="contact-proof-title">
        <div className="site-shell contact-proof-layout">
          <div className="contact-proof-copy">
            <p>NO FORM. NO SALES REP.</p>
            <h2 id="contact-proof-title">Talk to someone real before you join.</h2>
          </div>
          <div className="contact-proof-actions">
            <a href="tel:+27812705358">
              <span>01 / OWNER</span>
              <strong>Phone the owner</strong>
              <small>081 270 5358 ↗</small>
            </a>
            <a
              href={ECOM_TEAM_WHATSAPP}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>02 / TEAM</span>
              <strong>WhatsApp the ECOM team</strong>
              <small>Open WhatsApp ↗</small>
            </a>
            <a
              href={STUDENT_WHATSAPP}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>03 / STUDENT</span>
              <strong>Message a student</strong>
              <small>Ask them directly ↗</small>
            </a>
          </div>
        </div>
      </section>

      <section className="recognition section-pad">
        <div className="site-shell">
          <div className="section-heading recognition-heading">
            <p className="eyebrow">Recognition before another promise</p>
            <h2>How much have you already paid to <em>not</em> make a sale?</h2>
            <p>
              You are not lazy and you are not stupid. You bought self-study
              from people whose job finished the moment your card cleared.
            </p>
          </div>
          <div className="recognition-grid">
            {recognition.map((item) => (
              <article key={item.number}>
                <span>{item.number}</span>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </article>
            ))}
          </div>
          <div className="recognition-close">
            <span>THE OLD ANSWER</span>
            <s>Watch the videos again.</s>
            <i aria-hidden="true">→</i>
            <span>THE ECOM SA ANSWER</span>
            <strong>Open the store. Find the constraint. Fix it together.</strong>
          </div>
        </div>
      </section>

      <section className="manifesto section-pad" id="truth">
        <div className="site-shell manifesto-layout">
          <div className="manifesto-index">
            <span>01 / THE BUSINESS MODEL</span>
            <p>THE QUIET PART<br />OUT LOUD</p>
          </div>
          <div className="manifesto-copy">
            <p className="eyebrow eyebrow-light">
              “If you make money in ecom, why sell a course?”
            </p>
            <h2>Yes, we make money when you join.</h2>
            <p className="manifesto-lead">
              We want your $45 or R750 a month. We want thousands of members.
              We are not pretending this is charity.
            </p>
            <p>
              Now look at what that means. You can cancel future billing any
              month without a phone call or guilt trip. So we have to keep
              earning the right to stay on your bank statement. Staying must
              keep being worth it, which means the tools, feedback and room
              around your store must keep moving you forward.
            </p>
            <p>
              A normal course gets paid once, on the day you believe the sales
              page. After that, your results become your problem. We get judged
              again every month. Your progress is our proof. Your referrals are
              our growth. Your cancellation is our failure to stay useful.
            </p>
            <blockquote>
              Everything you assume about course sellers is true. We built the
              one where the incentives work in your favour.
            </blockquote>
          </div>
        </div>
        <div className="site-shell maths-row" aria-label="Ecom SA subscription model">
          <div><small>YOU PAY</small><strong>$45 / R750</strong><span>monthly membership</span></div>
          <b>+</b>
          <div><small>WE DELIVER</small><strong>Every month</strong><span>tools, reviews, support</span></div>
          <b>=</b>
          <div className="maths-result"><small>THE ALIGNMENT</small><strong>Stay useful or lose the member.</strong></div>
        </div>
      </section>

      <section className="system section-pad" id="system">
        <div className="site-shell">
          <div className="section-heading system-heading">
            <p className="eyebrow">The operating mechanism</p>
            <h2>Three weeks. Not because it is easy. Because deadlines with witnesses work.</h2>
          </div>
          <div className="week-grid">
            {weeks.map((week, index) => (
              <article className="week-card" key={week.label}>
                <div className="week-number">0{index + 1}</div>
                <p>{week.label}</p>
                <h3>{week.title}</h3>
                <div className="week-line" />
                <p className="week-body">{week.body}</p>
                <strong>{week.outcome}</strong>
              </article>
            ))}
          </div>
          <div className="cadence">
            <div><span>MON</span><strong>Targets</strong><p>Post the one outcome that matters this week.</p></div>
            <i />
            <div><span>WED</span><strong>Account review</strong><p>Read the actual store and ad numbers together.</p></div>
            <i />
            <div><span>FRI</span><strong>Receipts</strong><p>Show the evidence. Keep, kill or fix the next move.</p></div>
          </div>
        </div>
      </section>

      <section className="ai-section section-pad" id="ai">
        <div className="site-shell ai-layout">
          <div className="ai-copy">
            <p className="eyebrow">AI with a job to do</p>
            <h2>You do not need to become a media buyer after work.</h2>
            <p className="ai-lead">
              There is a 29-lesson Meta ads course in the classroom. We hope
              you rarely need it. The course is the manual in the cubbyhole.
            </p>
            <p>
              The working product is simpler. Paste your numbers into the Ecom
              SA prompts and use Claude or ChatGPT to understand what is
              working, what is dying and what deserves action before tomorrow.
              Store copy, advert angles, content calendars and supplier
              messages work the same way.
            </p>
            <strong>AI does the heavy lifting. You make the decisions.</strong>
          </div>
          <div className="ai-console" aria-label="Illustration of an Ecom SA AI campaign review">
            <div className="console-top">
              <div><i /><i /><i /></div>
              <span>ECOM SA / CAMPAIGN REVIEW</span>
              <b>LIVE INPUT</b>
            </div>
            <div className="console-input">
              <small>YOUR NUMBERS</small>
              <div className="metric-row">
                <div><span>SPEND</span><strong>R500</strong></div>
                <div><span>CLICKS</span><strong>84</strong></div>
                <div><span>ORDERS</span><strong>0</strong></div>
              </div>
            </div>
            <div className="console-analysis">
              <div className="analysis-label"><span>ANALYSIS</span><b>14:32</b></div>
              <h3>Your advert is getting attention. The store is losing the decision.</h3>
              <div className="action-row"><span>01</span><p><strong>Keep</strong> the current creative running.</p><b>KEEP</b></div>
              <div className="action-row"><span>02</span><p><strong>Fix</strong> the offer above the fold.</p><b>FIX</b></div>
              <div className="action-row"><span>03</span><p><strong>Review</strong> mobile checkout before more spend.</p><b>GATE</b></div>
            </div>
            <div className="console-prompt"><span>&gt;</span><p>Paste the next result. Make the next decision.</p><b>↵</b></div>
          </div>
        </div>
      </section>

      <section className="proof section-pad" id="proof">
        <div className="site-shell proof-layout">
          <div className="proof-copy">
            <p className="eyebrow eyebrow-light">Live operating proof</p>
            <h2>Watch us run our own money, including the losing days.</h2>
            <p>
              No screenshots from a different economy. Current store decisions,
              rand budgets, PayFast settlements and South African courier
              realities get broken down inside the classroom.
            </p>
            <p>
              There are no income guarantees. Anyone guaranteeing income is
              selling certainty they do not own. The promise here is narrower:
              you will have a process for knowing where you stand and what to
              inspect next.
            </p>
          </div>
          <div className="proof-ledger">
            <div className="ledger-head"><span>OPERATING LEDGER</span><b>CURRENT / SA</b></div>
            <div><span>THE WINNING DAYS</span><strong>Shown</strong><i /></div>
            <div><span>THE LOSING DAYS</span><strong>Shown</strong><i /></div>
            <div><span>AD ACCOUNT DECISIONS</span><strong>Explained</strong><i /></div>
            <div><span>LOCAL OPERATIONS</span><strong>Included</strong><i /></div>
            <p>Proof belongs in the operating room, with context.</p>
          </div>
        </div>
      </section>

      <section className="offer section-pad" id="pricing">
        <div className="site-shell offer-layout">
          <div className="offer-copy">
            <p className="eyebrow">Everything unlocks when you join</p>
            <h2>One membership. The full operating room.</h2>
            <p>
              Curriculum for the sequence. AI for the heavy lifting. Humans
              for the judgement calls. A cadence that refuses to let another
              month disappear into saved videos.
            </p>
            <div className="offer-list">
              {offerItems.map((item, index) => (
                <div key={item}><span>{String(index + 1).padStart(2, "0")}</span><strong>{item}</strong></div>
              ))}
            </div>
          </div>
          <aside className="price-card">
            <div className="price-card-top"><span>ECOM SA MEMBERSHIP</span><b>MONTHLY</b></div>
            <p>Join the room. Start at day one.</p>
            <div className="price-pair">
              <div><small>USD</small><strong><sup>$</sup>45</strong></div>
              <i />
              <div><small>ZAR</small><strong><sup>R</sup>750</strong></div>
            </div>
            <span className="per-month">PER MONTH</span>
            <SkoolLink className="button button-primary price-button">
              Join Ecom SA <Arrow />
            </SkoolLink>
            <ul>
              <li>Cancel future billing through Skool</li>
              <li>Digital access unlocks immediately</li>
              <li>No income or revenue guarantee</li>
              <li>Business expenses are separate</li>
            </ul>
            <p className="legal-line">
              Payments are non-refundable except where applicable consumer law
              requires otherwise. Shopify, domains, advertising, products,
              payment fees and couriers are separate costs.
            </p>
          </aside>
        </div>
      </section>

      <section className="home-dfy-upsell">
        <div className="site-shell home-dfy-layout">
          <div className="home-dfy-copy">
            <p className="eyebrow eyebrow-light">Optional execution upgrade</p>
            <h2>Do not want to build the store yourself?</h2>
            <p>
              Keep the ECOM SA operating system. Hand the technical build to a
              South African operator. Your finished Shopify store is built,
              checked and transferred into your name in five days.
            </p>
            <a className="button button-primary" href="/done-for-you">
              Explore Done For You <Arrow />
            </a>
          </div>
          <div className="home-dfy-ledger" aria-label="Done For You offer summary">
            <div className="home-dfy-ledger-head"><span>EXECUTION DESK</span><b>OPTIONAL</b></div>
            <div><span>DELIVERY TARGET</span><strong>5 days</strong></div>
            <div><span>OWNERSHIP</span><strong>Transferred to you</strong></div>
            <div><span>STARTING PRICE</span><strong>R1,999 once-off</strong></div>
            <p>Membership teaches the operation. Done For You removes the setup wall.</p>
          </div>
        </div>
      </section>

      <section className="qualifier">
        <div className="site-shell qualifier-layout">
          <span>FAIR WARNING</span>
          <p>
            This is a fast-paced program. We expect hard work and quick
            decisions because the deadline is real. If you want a course to
            collect, save your money. If you want a store to build, come in.
          </p>
        </div>
      </section>

      <section className="south-africa section-pad">
        <div className="flag-bars" aria-hidden="true"><i /><i /><i /></div>
        <div className="site-shell sa-layout">
          <p className="eyebrow eyebrow-light">Built for the country we are in</p>
          <div className="sa-stat">
            <strong>32.7%</strong>
            <span>national unemployment</span>
          </div>
          <div className="sa-stat">
            <strong>60.9%</strong>
            <span>unemployment among ages 15 to 24</span>
          </div>
          <p className="sa-source">Stats SA, Quarterly Labour Force Survey, Q1 2026</p>
          <h2>Nobody is coming to build your store for you. That is exactly why we built a room that will build it with you.</h2>
        </div>
      </section>

      <section className="faq section-pad" id="faq">
        <div className="site-shell faq-layout">
          <div className="faq-heading">
            <p className="eyebrow">Before you put money down</p>
            <h2>Clear answers. No sales-call fog.</h2>
          </div>
          <div className="faq-list">
            {faqs.map((faq, index) => (
              <details key={faq.question} open={index === 0}>
                <summary>
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  {faq.question}
                  <b aria-hidden="true">+</b>
                </summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="final-cta">
        <div className="final-grid" aria-hidden="true" />
        <div className="site-shell final-inner">
          <Image
            src="/images/skool-source/ecom-sa-icon.jpg"
            alt="Ecom SA"
            width={72}
            height={72}
            unoptimized
          />
          <p>YOUR NEXT WEDNESDAY REVIEW COULD HAVE YOUR STORE ON IT.</p>
          <h2>
            In three weeks you can have a store in market,
            <em> or another month of scrolling.</em>
          </h2>
          <div className="final-actions">
            <SkoolLink className="button button-primary final-button">
              Start my 21-day build <Arrow />
            </SkoolLink>
            <span>$45 / R750 per month</span>
          </div>
        </div>
      </section>

      <footer>
        <div className="site-shell footer-layout">
          <a className="brand" href="#top" aria-label="Ecom SA home">
            <Image src="/images/skool-source/ecom-sa-icon.jpg" alt="" width={32} height={32} unoptimized />
            <span>ECOM <b>SA</b></span>
          </a>
          <p>AI-powered ecommerce, built for South Africa.</p>
          <div className="footer-actions">
            <a href="/done-for-you">Done For You</a>
            <SkoolLink className="footer-link">Official Skool <Arrow /></SkoolLink>
          </div>
        </div>
      </footer>

      <div className="mobile-join">
        <div><strong>$45 / R750</strong><span>per month</span></div>
        <SkoolLink className="mobile-join-link">Start my 21-day build ↗</SkoolLink>
      </div>
    </main>
  );
}
