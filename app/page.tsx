import Image from "next/image";

const SKOOL_URL = "https://www.skool.com/amalfi-skool-3671/about";

const frustrations = [
  {
    number: "01",
    title: "You paid for mentorship. You got a video vault.",
    body: "The information was technically there. The person who sold it to you was nowhere to be found when your store was not converting.",
  },
  {
    number: "02",
    title: "You asked a real question. You got ‘keep testing.’",
    body: "Generic advice is easy to give. Opening your store, your numbers and your offer with you takes actual work.",
  },
  {
    number: "03",
    title: "You launched because the module said launch.",
    body: "No one checked the payment flow, courier setup, margins or product page before you started paying Meta for traffic.",
  },
  {
    number: "04",
    title: "No sales came in. The course had already moved on.",
    body: "You did not need another lesson. You needed someone to find the bottleneck and give you the next move.",
  },
];

const timeline = [
  {
    week: "Week 01",
    title: "Build the business",
    body: "Choose the product, do the maths, shape the brand and build the Shopify store. Connect payments and delivery before a rand goes into ads.",
    deliverable: "A live, working store",
  },
  {
    week: "Launch Gate",
    title: "Get checked before you spend",
    body: "We review the store, checkout, delivery, offer and tracking setup. Fix what is weak before traffic exposes it.",
    deliverable: "Approved to launch",
  },
  {
    week: "Week 02",
    title: "Take the offer to market",
    body: "Create the ads, publish the campaign and learn how to read the early signals without guessing or changing five things at once.",
    deliverable: "Ads live with guardrails",
  },
  {
    week: "Week 03",
    title: "Work towards the first sale",
    body: "Bring the store and the numbers into the room. We troubleshoot the real constraint, make the next change and keep the build moving.",
    deliverable: "First-sale target: 21 days",
  },
];

const leverage = [
  {
    label: "BUILD",
    title: "The store system",
    body: "Product direction, Rand-first margins, positioning, Shopify, payments, courier setup and one launch checklist.",
  },
  {
    label: "SELL",
    title: "The Meta ads system",
    body: "22 working prompts for product maths, angles, campaign reads, break-even decisions, testing and scaling discipline.",
  },
  {
    label: "CREATE",
    title: "The content engine",
    body: "Turn provable product facts into product pages, ads, organic posts and emails that sound like your store - not like AI.",
  },
  {
    label: "OPERATE",
    title: "The store and courier pack",
    body: "36 practical prompts for the customer messages, delivery decisions and operating details that start after the sale.",
  },
];

const faqs = [
  {
    question: "Is this another self-paced ecommerce course?",
    answer:
      "There is a classroom because you need a clear sequence. But the product is the full operating environment around it: the 21-day build, Launch Gate, weekly calls, store reviews, troubleshooting, community and AI tools you use while executing.",
  },
  {
    question: "What does the $750 entry fee cover?",
    answer:
      "It covers the front-loaded setup and onboarding into the build system. The ongoing $750 monthly membership covers continued access to the classroom, community, weekly support, reviews and the evolving Ecom SA toolset.",
  },
  {
    question: "Does AI build and run everything for me?",
    answer:
      "No. AI compresses research, drafting, analysis and repetitive setup. You still choose the product, approve the work, control the budget and do the execution. We use AI as leverage, not as a substitute for judgement.",
  },
  {
    question: "Do I need ecommerce or technical experience?",
    answer:
      "No coding is required. The first three weeks are designed to take you from the decisions that matter to a live store, a checked setup and ads in market. You do need to make time, respond to feedback and complete the work.",
  },
  {
    question: "Are Shopify, ads, stock and other services included?",
    answer:
      "No. Your Ecom SA membership is for the program, tools, community and mentorship. Shopify, your domain, advertising, products, payment fees and courier costs are separate business expenses.",
  },
  {
    question: "Is a first sale guaranteed?",
    answer:
      "The program is structured around a first-sale target within 21 days, and we do the work with you to remove avoidable blockers. Ecommerce still carries product, pricing, demand, advertising and execution risk. No honest operator can remove those realities.",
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

export default function Home() {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "EducationalOccupationalProgram",
    name: "Ecom SA",
    description:
      "A 21-day AI-powered ecommerce build program and ongoing mentorship community for South African founders.",
    provider: {
      "@type": "Organization",
      name: "Ecom SA",
    },
    areaServed: "ZA",
    offers: {
      "@type": "Offer",
      priceCurrency: "USD",
      price: "750",
      description: "$750 entry fee, then $750 per month",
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
            width={34}
            height={34}
            priority
          />
          <span>ECOM <b>SA</b></span>
        </a>
        <nav className="desktop-nav" aria-label="Main navigation">
          <a href="#program">The program</a>
          <a href="#support">Mentorship</a>
          <a href="#tools">AI tools</a>
          <a href="#pricing">Pricing</a>
        </nav>
        <SkoolLink className="nav-cta">
          Join on Skool <span aria-hidden="true">↗</span>
        </SkoolLink>
      </header>

      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-aurora" />
        <div className="site-shell hero-grid">
          <div className="hero-copy">
            <p className="eyebrow eyebrow-light">
              <span className="status-dot" aria-hidden="true" />
              South Africa&apos;s AI-powered ecommerce mentorship
            </p>
            <h1 id="hero-title">
              Build the store.
              <br />
              Launch the ads.
              <br />
              <em>Get real help.</em>
            </h1>
            <p className="hero-lead">
              A structured 21-day build for South Africans who are done buying
              courses and being left alone. Real mentorship when you get
              stuck. AI leverage for the work that slows you down.
            </p>
            <div className="hero-actions">
              <SkoolLink className="button button-primary">
                Join Ecom SA on Skool <span aria-hidden="true">↗</span>
              </SkoolLink>
              <a className="button button-ghost" href="#program">
                See the 21-day system <span aria-hidden="true">↓</span>
              </a>
            </div>
            <div className="price-line" aria-label="Program pricing">
              <span>$750 <small>entry</small></span>
              <i aria-hidden="true" />
              <span>$750 <small>per month</small></span>
              <i aria-hidden="true" />
              <span><small>Built for</small> South Africa</span>
            </div>
          </div>

          <div className="execution-board" aria-label="Ecom SA 21-day execution board">
            <div className="board-topbar">
              <div>
                <span className="board-mark">ESA</span>
                <p>21-day build room</p>
              </div>
              <span className="board-live"><i /> Cohort active</span>
            </div>
            <div className="board-title">
              <p>YOUR BUILD / CURRENT PATH</p>
              <strong>From blank page to a store in market.</strong>
            </div>
            <div className="board-stages">
              <div className="board-stage complete">
                <span>01</span>
                <div><strong>Build week</strong><small>Store, offer, margin</small></div>
                <b>7 days</b>
              </div>
              <div className="board-stage current">
                <span>02</span>
                <div><strong>Launch Gate</strong><small>Human store review</small></div>
                <b>Required</b>
              </div>
              <div className="board-stage">
                <span>03</span>
                <div><strong>Market week</strong><small>Creative and ads live</small></div>
                <b>7 days</b>
              </div>
              <div className="board-stage">
                <span>04</span>
                <div><strong>First-sale sprint</strong><small>Review, fix, optimise</small></div>
                <b>21-day target</b>
              </div>
            </div>
            <div className="mentor-prompt">
              <div className="mentor-avatar">JB</div>
              <div>
                <span>MENTOR REVIEW</span>
                <p>Bring the actual store. We&apos;ll find the next constraint together.</p>
              </div>
              <b aria-hidden="true">↗</b>
            </div>
          </div>
        </div>
        <div className="trust-rail">
          <div className="site-shell trust-track">
            <span>LIVE STORE BUILD</span><i />
            <span>LAUNCH GATE</span><i />
            <span>WEEKLY CALLS</span><i />
            <span>STORE REVIEWS</span><i />
            <span>SA-BUILT AI TOOLS</span><i />
            <span>SKOOL COMMUNITY</span>
          </div>
        </div>
      </section>

      <section className="frustration section-pad">
        <div className="site-shell">
          <div className="section-intro section-intro-wide">
            <p className="eyebrow">The problem nobody wants to admit</p>
            <h2>
              You finished the course.
              <br />
              You still didn&apos;t know what to do on Monday.
            </h2>
            <p>
              More information was never the missing piece. The missing piece
              was specific feedback at the exact moment your execution broke.
            </p>
          </div>
          <div className="frustration-grid">
            {frustrations.map((item) => (
              <article className="frustration-card" key={item.number}>
                <span>{item.number}</span>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </article>
            ))}
          </div>
          <div className="gap-statement">
            <span>THE ECOM SA DIFFERENCE</span>
            <p>
              The lesson tells you what good looks like. The community keeps
              you moving. The mentor helps you diagnose your version. The AI
              helps you do the work faster.
            </p>
          </div>
        </div>
      </section>

      <section className="program section-pad" id="program">
        <div className="site-shell">
          <div className="section-intro section-intro-inverse">
            <p className="eyebrow eyebrow-light">The 21-day operating system</p>
            <h2>A deadline. A gate. A real store in market.</h2>
            <p>
              Every week ends in an observable outcome. You are not collecting
              modules. You are moving one South African store towards a sale.
            </p>
          </div>
          <div className="timeline">
            {timeline.map((item, index) => (
              <article className="timeline-row" key={item.week}>
                <div className="timeline-index">
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  <i />
                </div>
                <p className="timeline-week">{item.week}</p>
                <div className="timeline-copy">
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </div>
                <strong>{item.deliverable}</strong>
              </article>
            ))}
          </div>
          <div className="program-note">
            <p>AI does not remove the work.</p>
            <strong>It removes the blank page, the admin drag and a lot of the guessing.</strong>
          </div>
        </div>
      </section>

      <section className="support section-pad" id="support">
        <div className="site-shell support-grid">
          <div className="support-copy">
            <p className="eyebrow">The part most courses remove</p>
            <h2>Someone stays in the room when it gets difficult.</h2>
            <p>
              The content gives us a shared language. The mentorship is where
              your product, your store and your numbers become the agenda.
            </p>
            <div className="support-points">
              <div><span>01</span><p><strong>Weekly calls</strong> for live questions, breakdowns and the decision in front of you now.</p></div>
              <div><span>02</span><p><strong>Store reviews</strong> that look at the experience a customer will actually see.</p></div>
              <div><span>03</span><p><strong>Troubleshooting</strong> across Shopify, payments, delivery, creative and ads.</p></div>
              <div><span>04</span><p><strong>Operator community</strong> where people are building at the same time, not applauding from the sidelines.</p></div>
            </div>
          </div>
          <div className="support-board">
            <div className="support-board-header">
              <div><i /><span>LIVE / STORE REVIEW</span></div>
              <b>ECOM SA</b>
            </div>
            <div className="review-window">
              <div className="review-sidebar">
                <span className="active" />
                <span />
                <span />
                <span />
              </div>
              <div className="review-content">
                <div className="review-site">
                  <small>YOUR STORE</small>
                  <div className="review-nav" />
                  <div className="review-product">
                    <div className="review-image" />
                    <div className="review-details"><i /><i /><i /><button /></div>
                  </div>
                </div>
                <div className="review-notes">
                  <p>REVIEW NOTES</p>
                  <div><span>01</span><strong>Offer clarity</strong><b>Fix now</b></div>
                  <div><span>02</span><strong>Mobile checkout</strong><b>Passed</b></div>
                  <div><span>03</span><strong>Margin gate</strong><b>Review</b></div>
                </div>
              </div>
            </div>
            <div className="support-caption">
              <span>Not a motivational call.</span>
              <strong>A working session on the business in front of us.</strong>
            </div>
          </div>
        </div>
      </section>

      <section className="tools section-pad" id="tools">
        <div className="site-shell">
          <div className="section-intro tools-intro">
            <p className="eyebrow">AI with a job to do</p>
            <h2>Less prompting for fun. More shipping the work.</h2>
            <p>
              Ecom SA&apos;s tools are written around the decisions South African
              stores actually face: Rand margins, Meta spend, customer copy,
              courier handoffs and the daily details that kill momentum.
            </p>
          </div>
          <div className="tool-grid">
            {leverage.map((item, index) => (
              <article className="tool-card" key={item.label}>
                <div className="tool-card-top"><span>{item.label}</span><b>{String(index + 1).padStart(2, "0")}</b></div>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
                <div className="tool-signal"><i /><i /><i /><i /><i /></div>
              </article>
            ))}
          </div>
          <div className="proof-strip">
            <div><strong>22</strong><span>Meta ads prompts</span></div>
            <div><strong>36</strong><span>Store + courier prompts</span></div>
            <div><strong>R</strong><span>Rand-first decision rules</span></div>
            <div><strong>1</strong><span>Connected build system</span></div>
          </div>
        </div>
      </section>

      <section className="transparency section-pad">
        <div className="site-shell transparency-grid">
          <div className="transparency-label">
            <span>NO. 05</span>
            <p>THE QUIET PART<br />OUT LOUD</p>
          </div>
          <div className="transparency-copy">
            <p className="eyebrow eyebrow-light">Radical transparency</p>
            <h2>Yes. We make money when you join.</h2>
            <p className="transparency-lead">
              This is a business. You pay us a $750 entry fee and $750 a month
              because we believe the structure, access, tools and support are
              worth paying for. We are not going to pretend otherwise.
            </p>
            <div className="transparency-rule" />
            <p>
              But this business only compounds if members win. Your progress
              becomes our proof. Your honest result gives our name weight.
              Members who get real help stay, refer and build the reputation
              we need. If all we deliver is videos and silence, you lose once
              and we lose for years.
            </p>
            <strong>That is the alignment: your execution is our reputation.</strong>
          </div>
        </div>
      </section>

      <section className="pricing section-pad" id="pricing">
        <div className="site-shell pricing-grid">
          <div className="pricing-copy">
            <p className="eyebrow">The investment</p>
            <h2>For someone ready to build. Not browse.</h2>
            <p>
              You do not need more saved videos. You need a store, a deadline,
              a review process and people who will tell you what needs fixing.
            </p>
            <div className="fit-list">
              <span>You make time to execute each week.</span>
              <span>You can take direct feedback without defending the first draft.</span>
              <span>You want AI leverage, not an AI lottery ticket.</span>
            </div>
          </div>
          <div className="pricing-card">
            <div className="pricing-card-top">
              <span>ECOM SA MEMBERSHIP</span>
              <b>ONE SERIOUS SEAT</b>
            </div>
            <div className="price-block">
              <div><small>Once-off entry</small><strong><sup>$</sup>750</strong></div>
              <i />
              <div><small>Ongoing membership</small><strong><sup>$</sup>750<em>/mo</em></strong></div>
            </div>
            <ul>
              <li>21-day guided store build</li>
              <li>Launch Gate store review</li>
              <li>Full classroom and implementation path</li>
              <li>Weekly calls, reviews and troubleshooting</li>
              <li>Ecom SA AI prompt packs and tools</li>
              <li>Private Skool operator community</li>
            </ul>
            <SkoolLink className="button button-primary pricing-cta">
              Join Ecom SA on Skool <span aria-hidden="true">↗</span>
            </SkoolLink>
            <p className="pricing-fineprint">
              Shopify, domain, advertising, product, payment and courier costs are separate.
            </p>
          </div>
        </div>
      </section>

      <section className="faq section-pad" id="faq">
        <div className="site-shell faq-grid">
          <div>
            <p className="eyebrow">Clear answers</p>
            <h2>Before you put money down.</h2>
          </div>
          <div className="faq-list">
            {faqs.map((faq, index) => (
              <details key={faq.question} open={index === 0}>
                <summary><span>{String(index + 1).padStart(2, "0")}</span>{faq.question}<b aria-hidden="true">+</b></summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="final-cta">
        <div className="final-glow" />
        <div className="site-shell final-inner">
          <Image
            src="/images/skool-source/ecom-sa-icon.jpg"
            alt="Ecom SA"
            width={72}
            height={72}
          />
          <p>THE NEXT COHORT STARTS WITH ONE DECISION.</p>
          <h2>Stop watching people build.<br /><em>Build yours.</em></h2>
          <p className="final-lead">$750 once-off entry + $750/month. Join through the official Ecom SA Skool.</p>
          <SkoolLink className="button button-primary final-button">
            Enter the Ecom SA build room <span aria-hidden="true">↗</span>
          </SkoolLink>
        </div>
      </section>

      <footer>
        <div className="site-shell footer-grid">
          <a className="brand" href="#top" aria-label="Ecom SA home">
            <Image src="/images/skool-source/ecom-sa-icon.jpg" alt="" width={32} height={32} />
            <span>ECOM <b>SA</b></span>
          </a>
          <p>AI-powered ecommerce mentorship for South Africa.</p>
          <SkoolLink className="footer-link">Official Skool <span aria-hidden="true">↗</span></SkoolLink>
        </div>
      </footer>

      <div className="mobile-join">
        <div><strong>$750 entry</strong><span>+ $750/month</span></div>
        <SkoolLink className="mobile-join-link">Join on Skool ↗</SkoolLink>
      </div>
    </main>
  );
}
