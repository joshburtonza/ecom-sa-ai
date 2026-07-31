import Image from "next/image";

const agents = [
  {
    number: "01",
    name: "Niche Scout",
    title: "Find a direction worth testing.",
    body: "Turn your budget, interests and experience into focused product directions shaped for South African demand—not a list of random trends.",
    outcome: "Niche shortlist · product angles · validation plan",
  },
  {
    number: "02",
    name: "Store Builder",
    title: "Go from product link to branded store.",
    body: "Give ecom SA a brief or supplier links. It shapes the brand, structure, copy and product presentation into a Shopify-ready build.",
    outcome: "Brand system · storefront · product catalogue",
  },
  {
    number: "03",
    name: "Creative Studio",
    title: "Create without the blank page.",
    body: "Generate product stories, selling pages, campaign angles, ad scripts and visual direction that all sound like the same brand.",
    outcome: "Product copy · ad concepts · content briefs",
  },
  {
    number: "04",
    name: "Growth Analyst",
    title: "Know the next move in your ad account.",
    body: "Bring in your campaign numbers and get a ranked view of what to inspect, stop, fix or scale—without pretending AI can remove business risk.",
    outcome: "Performance read · safe next action · weekly rhythm",
  },
  {
    number: "05",
    name: "Numbers Desk",
    title: "See the margin before you spend.",
    body: "Work in Rand with product cost, payment fees, courier cost and ad spend visible. Know the breakeven point before a campaign goes live.",
    outcome: "True margin · breakeven ROAS · pricing guardrails",
  },
  {
    number: "06",
    name: "Ops Copilot",
    title: "Keep orders moving without the admin fog.",
    body: "Turn customer replies, order checks, fulfilment steps and courier handoffs into calm, repeatable operating routines.",
    outcome: "Reply drafts · order checks · dispatch workflow",
  },
];

const steps = [
  {
    number: "1",
    title: "Tell it what you want to build",
    body: "Start with a product idea, a niche, a rough brief or links from the supplier you already trust.",
  },
  {
    number: "2",
    title: "Shape the business with AI",
    body: "Choose the direction while ecom SA develops the brand, product story, storefront and launch assets around it.",
  },
  {
    number: "3",
    title: "Publish to your Shopify",
    body: "Move the approved store into Shopify, connect the services you choose and follow one clear launch checklist.",
  },
  {
    number: "4",
    title: "Run the daily work in one place",
    body: "Come back for campaign decisions, content, customer communication, profit checks and order operations.",
  },
];

const comparison = [
  ["Finding a niche", "Hours of trend hunting", "SA-aware directions to test"],
  ["Building the store", "Theme, freelancers and rewrites", "One guided AI build"],
  ["Making content", "Another blank page every day", "On-brand angles and briefs"],
  ["Reading ads", "Dashboards without a decision", "A ranked next move"],
  ["Checking profit", "Hope the margin works", "Rand-first guardrails"],
  ["Running orders", "Tabs, messages and memory", "Repeatable operating flows"],
];

const faqs = [
  {
    question: "Is ecom SA only for people starting from zero?",
    answer:
      "No. A first-time founder can use it to choose a direction and build properly from the start. An existing store can use the same system to improve product pages, creative, ad decisions, margins and operations.",
  },
  {
    question: "Does the AI run the business for me?",
    answer:
      "It handles a large part of the research, drafting, analysis and repetitive setup. You still approve what goes live, control your budget, choose suppliers and make the final business decisions. ecom SA is leverage, not a promise of passive income.",
  },
  {
    question: "Do I need technical or design experience?",
    answer:
      "No coding is required. The product is being designed as a guided conversation and visual workflow, so you can make strong choices without learning a stack of specialist tools first.",
  },
  {
    question: "Will it work with Shopify?",
    answer:
      "Yes. Shopify is the first commerce platform ecom SA is being built around. Your Shopify subscription, domain, payment provider, advertising and courier costs remain separate.",
  },
  {
    question: "Is this only for dropshipping?",
    answer:
      "Dropshipping is a core use case, but the operating system also fits founders selling their own products, testing a small catalogue or improving an existing online store.",
  },
  {
    question: "Does ecom SA guarantee sales?",
    answer:
      "No. Ecommerce involves product, pricing, creative, demand, service and execution risk. ecom SA helps you make the work faster and the decisions clearer; it cannot guarantee a financial result.",
  },
];

export default function Home() {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "ecom SA",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    description:
      "An AI commerce operating system for South African founders, from product direction and Shopify store building to creative, advertising analysis and operations.",
    areaServed: "ZA",
  };

  return (
    <main id="top">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <header className="site-header">
        <a className="wordmark" href="#top" aria-label="ecom SA home">
          ecom<span>SA</span>
        </a>
        <nav className="desktop-nav" aria-label="Main navigation">
          <a href="#platform">Platform</a>
          <a href="#how">How it works</a>
          <a href="#difference">Why ecom SA</a>
          <a href="#faq">FAQ</a>
        </nav>
        <a
          className="nav-cta"
          href="mailto:support@saveyourjob.co.za?subject=ecom%20SA%20founding%20access"
        >
          Founding access <span aria-hidden="true">↗</span>
        </a>
      </header>

      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-glow hero-glow-one" />
        <div className="hero-glow hero-glow-two" />
        <div className="hero-grid site-shell">
          <div className="hero-copy">
            <p className="eyebrow eyebrow-light">
              <span className="pulse" aria-hidden="true" />
              South Africa&apos;s AI commerce operating system
            </p>
            <h1 id="hero-title">
              Start the store.
              <br />
              Run the business.
              <br />
              <em>Let AI lift the load.</em>
            </h1>
            <p className="hero-lead">
              ecom SA brings product discovery, brand building, Shopify,
              content, Meta ads and store operations into one guided AI
              workspace—built for the realities of selling in South Africa.
            </p>
            <div className="hero-actions">
              <a
                className="button button-primary"
                href="mailto:support@saveyourjob.co.za?subject=ecom%20SA%20founding%20access"
              >
                Join the founding list <span aria-hidden="true">↗</span>
              </a>
              <a className="button button-ghost" href="#how">
                See the full flow <span aria-hidden="true">↓</span>
              </a>
            </div>
            <p className="hero-note">
              Shopify-ready <i /> Built for SA <i /> No code required
            </p>
          </div>

          <div className="hero-visual" aria-label="ecom SA AI control room">
            <div className="visual-frame">
              <Image
                src="/images/ecom-ai-control-room.png"
                alt="An AI commerce control room combining product, messaging and fulfilment workflows"
                fill
                priority
                sizes="(max-width: 900px) 92vw, 48vw"
              />
              <div className="visual-scrim" />
              <div className="visual-topbar">
                <span>ecom SA control room</span>
                <span className="live-status">
                  <b aria-hidden="true" /> AI online
                </span>
              </div>
              <div className="floating-card floating-card-one">
                <span>STORE BUILD</span>
                <strong>Brand direction ready</strong>
                <div className="progress-track">
                  <i />
                </div>
              </div>
              <div className="floating-card floating-card-two">
                <span>NEXT BEST ACTION</span>
                <strong>Review margin before scaling</strong>
                <small>Confidence: high</small>
              </div>
            </div>
            <div className="orbit-label orbit-label-one">Product intelligence</div>
            <div className="orbit-label orbit-label-two">Store operations</div>
          </div>
        </div>
        <div className="capability-strip" aria-label="Core capabilities">
          <div className="capability-track">
            <span>Niche intelligence</span>
            <i />
            <span>Shopify store builder</span>
            <i />
            <span>Product creative</span>
            <i />
            <span>Meta ad analysis</span>
            <i />
            <span>Profit guardrails</span>
            <i />
            <span>Order operations</span>
          </div>
        </div>
      </section>

      <section className="manifesto section-pad">
        <div className="site-shell manifesto-grid">
          <p className="section-kicker">The idea</p>
          <div>
            <h2>
              Ecommerce should not require a designer, a media buyer, an
              analyst and <em>six disconnected tools.</em>
            </h2>
            <p>
              ecom SA gives one founder an AI team for the work that normally
              slows a store down. It turns decisions into a guided flow, keeps
              the context in one place and gives you back the time to actually
              build the business.
            </p>
          </div>
        </div>
        <div className="site-shell principle-row">
          <div>
            <strong>One guided flow</strong>
            <span>From idea to live-store checklist</span>
          </div>
          <div>
            <strong>SA context built in</strong>
            <span>Rand margins, local payments and courier reality</span>
          </div>
          <div>
            <strong>You stay in control</strong>
            <span>AI prepares. You approve.</span>
          </div>
        </div>
      </section>

      <section className="agent-section section-pad" id="platform">
        <div className="site-shell">
          <div className="section-heading section-heading-split">
            <div>
              <p className="eyebrow">The platform</p>
              <h2>Your entire ecommerce team, inside one workspace.</h2>
            </div>
            <p>
              Each AI agent is specialised. Together they carry the context of
              your products, brand, numbers and operating rules forward.
            </p>
          </div>
          <div className="agent-grid">
            {agents.map((agent) => (
              <article className="agent-card" key={agent.name}>
                <div className="agent-card-top">
                  <span>{agent.number}</span>
                  <p>{agent.name}</p>
                </div>
                <h3>{agent.title}</h3>
                <p>{agent.body}</p>
                <div className="agent-outcome">
                  <span>OUTPUT</span>
                  <strong>{agent.outcome}</strong>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="workflow section-pad" id="how">
        <div className="site-shell">
          <div className="section-heading workflow-heading">
            <p className="eyebrow eyebrow-light">How it works</p>
            <h2>From “I have an idea” to a store you can actually run.</h2>
            <p>
              No maze of tutorials. No handoff between five freelancers. One
              connected build process that remembers what you are creating.
            </p>
          </div>

          <div className="workflow-grid">
            <div className="step-list">
              {steps.map((step) => (
                <article className="step" key={step.number}>
                  <span>{step.number}</span>
                  <div>
                    <h3>{step.title}</h3>
                    <p>{step.body}</p>
                  </div>
                </article>
              ))}
            </div>

            <div className="workflow-demo">
              <div className="demo-window">
                <div className="demo-chrome">
                  <div>
                    <i />
                    <i />
                    <i />
                  </div>
                  <span>BUILD / PROJECT 01</span>
                </div>
                <div className="demo-body">
                  <div className="demo-sidebar">
                    <strong>e.</strong>
                    <span className="active" />
                    <span />
                    <span />
                    <span />
                  </div>
                  <div className="demo-content">
                    <p>GOOD MORNING, FOUNDER</p>
                    <h3>What are we building today?</h3>
                    <div className="prompt-box">
                      <span>
                        A modern recovery brand for South Africans who train
                        before work...
                      </span>
                      <b aria-hidden="true">↑</b>
                    </div>
                    <div className="demo-results">
                      <div>
                        <span>01</span>
                        <strong>Niche direction</strong>
                        <small>Recovery &amp; performance</small>
                      </div>
                      <div>
                        <span>02</span>
                        <strong>Brand world</strong>
                        <small>Clean · technical · focused</small>
                      </div>
                      <div>
                        <span>03</span>
                        <strong>Launch route</strong>
                        <small>6 products · Shopify</small>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="demo-callout">
                <span>AI RECOMMENDATION</span>
                <strong>Validate the hero product before expanding the range.</strong>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="showcase section-pad">
        <div className="site-shell showcase-grid">
          <div className="showcase-copy">
            <p className="eyebrow">One connected system</p>
            <h2>The same brand brain, from first product to final parcel.</h2>
            <p>
              Your creative should know the product. Your ad analysis should
              know the margin. Your customer replies should know the promise on
              the product page. ecom SA keeps those threads connected.
            </p>
            <ul>
              <li>
                <span>01</span> Brand and product context stays consistent
              </li>
              <li>
                <span>02</span> Every tool feeds the next useful action
              </li>
              <li>
                <span>03</span> Repetitive work becomes a reusable routine
              </li>
            </ul>
          </div>
          <div className="image-stack">
            <figure className="stack-card stack-card-back">
              <Image
                src="/images/ecom-growth-ai.png"
                alt="AI growth analysis interface for an ecommerce store"
                fill
                sizes="(max-width: 900px) 78vw, 28vw"
              />
            </figure>
            <figure className="stack-card stack-card-middle">
              <Image
                src="/images/ecom-creative-ai.png"
                alt="AI creative generation interface for ecommerce product campaigns"
                fill
                sizes="(max-width: 900px) 78vw, 28vw"
              />
            </figure>
            <figure className="stack-card stack-card-front">
              <Image
                src="/images/ecom-operations-ai.png"
                alt="AI operations workflow for ecommerce orders and deliveries"
                fill
                sizes="(max-width: 900px) 78vw, 28vw"
              />
            </figure>
          </div>
        </div>
      </section>

      <section className="difference section-pad" id="difference">
        <div className="site-shell">
          <div className="section-heading section-heading-split">
            <div>
              <p className="eyebrow">The ecom SA difference</p>
              <h2>Less homework. More forward motion.</h2>
            </div>
            <p>
              This is not another library of videos telling you what to do.
              It is an operating layer that helps you do the work.
            </p>
          </div>
          <div className="comparison-table" role="table" aria-label="The old way compared with ecom SA">
            <div className="comparison-row comparison-head" role="row">
              <span role="columnheader">The job</span>
              <span role="columnheader">The old way</span>
              <span role="columnheader">With ecom SA</span>
            </div>
            {comparison.map(([job, oldWay, ecomWay]) => (
              <div className="comparison-row" role="row" key={job}>
                <strong role="cell">{job}</strong>
                <span role="cell">{oldWay}</span>
                <span role="cell" className="ecom-cell">
                  <i aria-hidden="true">✓</i> {ecomWay}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="local-section section-pad">
        <div className="site-shell local-grid">
          <div className="local-map" aria-hidden="true">
            <div className="map-grid" />
            <span className="map-point point-one" />
            <span className="map-point point-two" />
            <span className="map-point point-three" />
            <span className="map-ring" />
            <strong>ZA</strong>
            <small>LOCAL CONTEXT ONLINE</small>
          </div>
          <div className="local-copy">
            <p className="eyebrow eyebrow-light">Built here, for here</p>
            <h2>Not global ecommerce advice with “South Africa” pasted on top.</h2>
            <p>
              ecom SA is shaped by the work of building and running real local
              stores. Rand margins. Shopify. Meta. Payment fees. Supplier lead
              times. Courier handoffs. The details that decide whether an idea
              works here.
            </p>
            <div className="local-tags">
              <span>Rand-first economics</span>
              <span>Local fulfilment reality</span>
              <span>SA customer context</span>
              <span>Built from live operations</span>
            </div>
          </div>
        </div>
      </section>

      <section className="audience section-pad">
        <div className="site-shell">
          <div className="section-heading">
            <p className="eyebrow">Made for builders</p>
            <h2>Wherever you are starting, there is a clear next move.</h2>
          </div>
          <div className="audience-grid">
            <article>
              <span>STARTING FROM ZERO</span>
              <h3>Turn an interest into a launchable direction.</h3>
              <p>
                Find the niche, understand the numbers and build the first
                version without needing an agency or technical background.
              </p>
            </article>
            <article>
              <span>ALREADY HAVE A STORE</span>
              <h3>Fix the bottlenecks stealing your week.</h3>
              <p>
                Improve the product story, create more consistently, read your
                ads clearly and make operations less dependent on memory.
              </p>
            </article>
            <article>
              <span>BUILDING WITH A TEAM</span>
              <h3>Give everyone one operating brain.</h3>
              <p>
                Keep brand rules, campaign thinking and store processes in a
                shared system instead of scattered messages and documents.
              </p>
            </article>
          </div>
        </div>
      </section>

      <section className="control-statement">
        <div className="site-shell">
          <p>AI should not replace your judgement.</p>
          <h2>It should give your judgement leverage.</h2>
          <div className="control-line">
            <span>AI researches</span>
            <i />
            <span>AI prepares</span>
            <i />
            <span>You decide</span>
          </div>
        </div>
      </section>

      <section className="faq section-pad" id="faq">
        <div className="site-shell faq-grid">
          <div className="faq-intro">
            <p className="eyebrow">Straight answers</p>
            <h2>Before you build with us.</h2>
            <p>
              ecom SA is designed to make ecommerce work dramatically easier.
              It does not remove the need for care, judgement or effort.
            </p>
          </div>
          <div className="faq-list">
            {faqs.map((faq, index) => (
              <details key={faq.question} open={index === 0}>
                <summary>
                  {faq.question}
                  <span aria-hidden="true">+</span>
                </summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="final-cta" id="founding">
        <div className="final-glow" />
        <div className="site-shell final-cta-inner">
          <p className="eyebrow eyebrow-light">Founding access</p>
          <h2>Build your store with an AI team that understands where you sell.</h2>
          <p>
            Join the first ecom SA cohort and help shape the operating system
            South African founders actually need.
          </p>
          <a
            className="button button-primary button-large"
            href="mailto:support@saveyourjob.co.za?subject=ecom%20SA%20founding%20access"
          >
            Request founding access <span aria-hidden="true">↗</span>
          </a>
          <small>Early product preview · founding details sent directly</small>
        </div>
      </section>

      <footer>
        <div className="site-shell footer-grid">
          <div>
            <a className="wordmark wordmark-footer" href="#top">
              ecom<span>SA</span>
            </a>
            <p>AI commerce, built for South Africa.</p>
          </div>
          <div className="footer-links">
            <a href="#platform">Platform</a>
            <a href="#how">How it works</a>
            <a href="#difference">Why ecom SA</a>
            <a href="#faq">FAQ</a>
          </div>
          <div className="footer-meta">
            <p>Johannesburg · South Africa</p>
            <p>© 2026 ecom SA</p>
          </div>
        </div>
      </footer>
    </main>
  );
}
