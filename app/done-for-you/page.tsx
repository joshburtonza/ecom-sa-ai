import type { Metadata } from "next";
import Image from "next/image";
import ProductNav from "../product-nav";

const SKOOL_URL = "https://www.skool.com/amalfi-skool-3671/about";
const STORE_CHECKOUT =
  "https://www.done4u-ecomm.co.za/cart/47961809584291:1";
const COMPLETE_CHECKOUT =
  "https://www.done4u-ecomm.co.za/cart/47961809649827:1";
const ADS_CHECKOUT =
  "https://www.done4u-ecomm.co.za/checkouts/cn/hWNFLZd3OVMHPzZigfFmIR7L/en-za?_r=AQABIBv2wl2O0WghOUcZqeGCSdoFe_m6dYu11FdliRNlyjE&cart_link_id=C5qAHWZ2";
const ADS_CHECKOUT_ALT =
  "https://www.done4u-ecomm.co.za/checkouts/cn/hWNFLZd3OVMHPzZigfFmIR7L/en-za?_r=AQABDeb-Ks4iOOCvCLVLaZ2_beUjURqoER2UQJkhVxjRUfM&cart_link_id=cRQAyoez";

export const metadata: Metadata = {
  title: "ECOM SA Done For You | Your Shopify store built in 5 days",
  description:
    "Skip the technical setup. Get a complete Shopify store built, transferred into your name and delivered in 5 days. From R1,999 once-off.",
  alternates: { canonical: "/done-for-you" },
  openGraph: {
    title: "Done for you. Your store, built in 5 days.",
    description:
      "A complete South African Shopify store, built and transferred into your name. From R1,999 once-off.",
    url: "/done-for-you",
    images: [
      {
        url: "/images/done-for-you-og.png",
        width: 1200,
        height: 630,
        alt: "ECOM SA Done For You — your store, built in 5 days",
      },
    ],
    type: "website",
    locale: "en_ZA",
    siteName: "ECOM SA",
  },
  twitter: {
    card: "summary_large_image",
    title: "Done for you. Your store, built in 5 days.",
    description: "A complete Shopify store from R1,999 once-off.",
    images: ["/images/done-for-you-og.png"],
  },
};

const buildItems = [
  "Premium-theme Shopify build",
  "Custom product images",
  "Hero and banner graphics",
  "Product copy written for you",
  "Essential policy pages",
  "Trust and secure-checkout styling",
  "Mobile optimisation",
  "Transfer into your ownership",
];

const faqs = [
  {
    question: "Do I need any technical skills?",
    answer:
      "No. You send the product or niche and approve the direction. The store setup, design, copy, pages and mobile checks are handled for you.",
  },
  {
    question: "Do I really own the store?",
    answer:
      "Yes. The completed store is transferred into your name. It is not rented from ECOM SA or locked to the fulfilment team.",
  },
  {
    question: "How quickly is it delivered?",
    answer:
      "Delivery is targeted within five days after payment clears and the required product information has been supplied.",
  },
  {
    question: "Can you help me choose what to sell?",
    answer:
      "The team can give input and point you toward products that tend to fit the South African market. The final product decision remains yours.",
  },
  {
    question: "Does this guarantee sales?",
    answer:
      "No. The service guarantees the agreed build scope, not revenue. Your product, offer, ad spend, media buying and ongoing operation still affect the result.",
  },
  {
    question: "Is ECOM SA membership included?",
    answer:
      "No. Done For You is a separate once-off execution service. ECOM SA membership remains the monthly training, tools, reviews and community layer.",
  },
];

function ExternalButton({ href, children, className = "" }: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <a
      className={`button button-primary ${className}`.trim()}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
    >
      {children} <span aria-hidden="true">↗</span>
    </a>
  );
}

export default function DoneForYouPage() {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: "ECOM SA Done For You",
    description:
      "A complete Shopify store built and transferred to the buyer within five days.",
    areaServed: "ZA",
    provider: {
      "@type": "Organization",
      name: "Done4U E-Commerce",
      url: "https://www.done4u-ecomm.co.za",
    },
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Done For You packages",
      itemListElement: [
        {
          "@type": "Offer",
          name: "The Store",
          priceCurrency: "ZAR",
          price: "1999",
          url: STORE_CHECKOUT,
        },
        {
          "@type": "Offer",
          name: "The Complete Business",
          priceCurrency: "ZAR",
          price: "4999",
          url: COMPLETE_CHECKOUT,
        },
        {
          "@type": "Offer",
          name: "5 Static Ads",
          priceCurrency: "ZAR",
          price: "1000",
          url: ADS_CHECKOUT,
        },
      ],
    },
  };

  return (
    <main className="dfy-page" id="top">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <header className="site-header dfy-header">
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
        <ProductNav current="done4u" />
        <a className="nav-cta" href="#packages">
          Choose your build <span aria-hidden="true">↓</span>
        </a>
      </header>

      <section className="dfy-hero" aria-labelledby="dfy-hero-title">
        <div className="hero-grid-lines" aria-hidden="true" />
        <div className="site-shell dfy-hero-layout">
          <div className="dfy-hero-copy">
            <p className="eyebrow eyebrow-light">
              <span className="live-dot" /> ECOM SA // optional execution route
            </p>
            <h1 id="dfy-hero-title">
              Skip the setup wall.<br />
              <span>Own the finished store.</span>
            </h1>
            <p className="dfy-hero-lead">
              You do not need another 40-hour tutorial. Send the Done4U
              fulfilment team the product. Get a professional Shopify store,
              built properly and transferred into your name in five days.
            </p>
            <div className="hero-actions">
              <a className="button button-primary" href="#packages">
                See the packages <span aria-hidden="true">↓</span>
              </a>
              <a className="button button-secondary" href="/">
                I want to build it with ECOM SA <span aria-hidden="true">↗</span>
              </a>
            </div>
            <div className="dfy-proof-line" aria-label="Done For You highlights">
              <span>5-day delivery</span><i />
              <span>100% yours</span><i />
              <span>No coding</span>
            </div>
          </div>

          <aside className="dfy-work-order" aria-label="Example Done For You work order">
            <div className="dfy-order-head">
              <span>BUILD ORDER / ZA</span><b>READY</b>
            </div>
            {[
              ["01", "Brand direction", "DONE"],
              ["02", "Store and product pages", "DONE"],
              ["03", "Mobile checkout", "TESTED"],
              ["04", "Ownership transfer", "YOUR NAME"],
            ].map(([number, item, status]) => (
              <div className="dfy-order-row" key={number}>
                <span>{number}</span><strong>{item}</strong><b>{status}</b>
              </div>
            ))}
            <div className="dfy-order-total">
              <small>DELIVERY TARGET</small><strong>5 DAYS</strong>
            </div>
            <p>Built. Checked. Handed over.</p>
          </aside>
        </div>
        <div className="signal-rail">
          <div className="site-shell">
            <span>STORE DESIGN</span><i />
            <span>PRODUCT COPY</span><i />
            <span>TRUST PAGES</span><i />
            <span>MOBILE CHECKOUT</span><i />
            <span>OWNERSHIP TRANSFER</span>
          </div>
        </div>
      </section>

      <section className="dfy-friction section-pad">
        <div className="site-shell">
          <div className="dfy-section-heading">
            <p className="eyebrow">The part the course left out</p>
            <h2>The exciting 20% was easy to sell. The boring 80% stopped the business.</h2>
            <p>
              Theme settings. Product pages. Policies. Mobile layout. Payment
              flow. None of it looks glamorous in an advert. All of it has to
              work before a customer trusts you with money.
            </p>
          </div>
          <div className="dfy-friction-grid">
            {[
              "A homepage that still looks like the theme demo",
              "A blank product description and no angle",
              "Shipping and returns pages you forgot existed",
              "Images that make the product look untrustworthy",
              "A mobile checkout nobody actually tested",
              "More monthly apps quietly eating the margin",
            ].map((item, index) => (
              <article key={item}>
                <span>{String(index + 1).padStart(2, "0")}</span>
                <p>{item}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="dfy-bridge section-pad">
        <div className="site-shell dfy-bridge-layout">
          <div>
            <p className="eyebrow eyebrow-light">The clean split</p>
            <h2>Learn to operate it. Or pay us to build it. Both are honest choices.</h2>
          </div>
          <div className="dfy-route-cards">
            <article>
              <span>ROUTE 01 / MEMBERSHIP</span>
              <h3>Build it with ECOM SA</h3>
              <p>AI prompts, training, inspections, reviews and community for R750 per month.</p>
              <a href="/">See the operating room ↗</a>
            </article>
            <article>
              <span>ROUTE 02 / ONCE-OFF</span>
              <h3>Have it built for you</h3>
              <p>A finished store in your name, from R1,999 once-off.</p>
              <a href="#packages">Choose the build ↓</a>
            </article>
          </div>
        </div>
      </section>

      <section className="dfy-process section-pad" id="how">
        <div className="site-shell">
          <div className="dfy-section-heading dfy-section-heading-light">
            <p className="eyebrow eyebrow-light">Three steps. Five days. Done.</p>
            <h2>You stay the owner. We do the heavy lifting.</h2>
          </div>
          <div className="dfy-process-grid">
            <article><span>01</span><h3>Send the product</h3><p>Share the product, niche or rough idea. If you are unsure, the team can give you input before the final call.</p><b>YOUR DECISION</b></article>
            <article><span>02</span><h3>Done4U builds the store</h3><p>Design, copy, product visuals, trust pages, mobile layout and checkout styling are handled as one complete build.</p><b>THEIR WORK</b></article>
            <article><span>03</span><h3>You get the keys</h3><p>The finished Shopify store is transferred into your name. You own it and operate it however you choose.</p><b>YOUR ASSET</b></article>
          </div>
        </div>
      </section>

      <section className="dfy-operator section-pad">
        <div className="site-shell dfy-operator-layout">
          <div>
            <p className="eyebrow">Who is doing the work</p>
            <h2>Built by an operator still dealing with real Monday-morning problems.</h2>
            <p>
              Fulfilment is handled by Done4U E-Commerce, founded by Derik—an
              operator running five live Shopify stores in South Africa. The
              setup is shaped by real ad spend, real customers and the expensive
              mistakes that happen before a store starts working.
            </p>
          </div>
          <div className="dfy-operator-ledger">
            <div><strong>5</strong><span>live stores</span></div>
            <div><strong>SA</strong><span>local-market build</span></div>
            <div><strong>5D</strong><span>delivery target</span></div>
            <p>No rented supercar. No passive-income theatre. Just the build.</p>
          </div>
        </div>
      </section>

      <section className="dfy-packages section-pad" id="packages">
        <div className="site-shell">
          <div className="dfy-section-heading">
            <p className="eyebrow">Choose your build</p>
            <h2>Start with the store. Add the launch assets when you need them.</h2>
            <p>All prices are once-off and processed securely through the Done4U Shopify checkout.</p>
          </div>

          <div className="dfy-package-grid">
            <article className="dfy-package-card">
              <div className="dfy-package-top"><span>OPTION 01</span><b>THE STORE</b></div>
              <p>A complete professional Shopify store built around your product and handed over to you.</p>
              <div className="dfy-price"><small>R</small><strong>1,999</strong><span>once-off</span></div>
              <ul>
                {buildItems.map((item) => <li key={item}>{item}</li>)}
              </ul>
              <ExternalButton href={STORE_CHECKOUT} className="dfy-package-button">
                Get The Store
              </ExternalButton>
            </article>

            <article className="dfy-package-card dfy-package-featured">
              <div className="dfy-package-ribbon">MOST CHOSEN / READY TO LAUNCH</div>
              <div className="dfy-package-top"><span>OPTION 02</span><b>COMPLETE BUSINESS</b></div>
              <p>The full store plus the assets required to start advertising from day one.</p>
              <div className="dfy-price"><small>R</small><strong>4,999</strong><span>once-off</span></div>
              <ul>
                <li><strong>Everything in The Store</strong></li>
                <li>Your domain connected</li>
                <li>5 static Meta ad creatives</li>
                <li>2 video ad creatives</li>
                <li>Launch-ready handover</li>
              </ul>
              <ExternalButton href={COMPLETE_CHECKOUT} className="dfy-package-button">
                Get The Complete Business
              </ExternalButton>
            </article>
          </div>

          <article className="dfy-ads-strip">
            <div className="dfy-ads-number">5</div>
            <div><span>ALREADY HAVE THE STORE?</span><h3>Get five static ads built for Meta.</h3><p>Scroll-stopping creative, ready to run on Facebook and Instagram.</p></div>
            <div className="dfy-ads-price"><small>R</small><strong>1,000</strong><span>once-off</span></div>
            <ExternalButton href={ADS_CHECKOUT} className="dfy-ads-button">Get the ads</ExternalButton>
          </article>

          <div className="dfy-included">
            <p className="eyebrow">Every store build includes</p>
            <div>
              {buildItems.map((item, index) => (
                <span key={item}><b>{String(index + 1).padStart(2, "0")}</b>{item}</span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="dfy-membership-loop section-pad" aria-labelledby="dfy-membership-title">
        <div className="site-shell dfy-membership-loop-layout">
          <div className="dfy-membership-copy">
            <p className="eyebrow eyebrow-light">The handover is not the finish line</p>
            <h2 id="dfy-membership-title">
              Done4U builds the store.<br />
              <em>ECOM SA helps you operate it.</em>
            </h2>
            <p>
              A finished Shopify store does not choose the next product, read
              your ad data or tell you what to fix. Let Done4U remove the setup
              wall. Add ECOM SA for the 21-day system, AI tools, reviews and
              operator community that come after the handover.
            </p>
          </div>

          <aside className="dfy-membership-card" aria-label="ECOM SA membership offer">
            <div className="dfy-membership-card-top">
              <span>ONGOING OPERATING LAYER</span>
              <b>OPTIONAL</b>
            </div>
            <div className="dfy-membership-price">
              <strong>$45 / R750</strong>
              <span>per month</span>
            </div>
            <ul>
              <li>The enforced 21-day launch path</li>
              <li>36 AI-guided store prompts</li>
              <li>Meta Ads training and account reviews</li>
              <li>South African operator community</li>
            </ul>
            <a
              className="button button-primary dfy-membership-button"
              href={SKOOL_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              Add ECOM SA to my build <span aria-hidden="true">↗</span>
            </a>
            <small>Separate monthly membership. Cancel future billing any time.</small>
          </aside>
        </div>
      </section>

      <section className="dfy-scope section-pad" id="scope">
        <div className="site-shell dfy-scope-layout">
          <div>
            <p className="eyebrow eyebrow-light">The honest scope</p>
            <h2>We remove the setup grind. We do not pretend the rest is magic.</h2>
          </div>
          <div className="dfy-scope-list">
            <article><span>01</span><div><h3>You choose the business.</h3><p>Bring the product or ask for input. The final product, niche and business decisions remain yours.</p></div></article>
            <article><span>02</span><div><h3>You control the spend.</h3><p>You create and manage your social pages, ad account and advertising budget. Creatives are supplied only where included.</p></div></article>
            <article><span>03</span><div><h3>There is no revenue promise.</h3><p>No honest operator can guarantee sales. The promise is a credible, complete build delivered to the agreed scope.</p></div></article>
            <article><span>04</span><div><h3>The service is separate.</h3><p>Done For You is a once-off paid service fulfilled by Done4U E-Commerce. ECOM SA membership, Shopify fees, domains, apps, products and ad spend are separate.</p></div></article>
          </div>
        </div>
      </section>

      <section className="dfy-faq section-pad">
        <div className="site-shell faq-layout">
          <div className="faq-heading">
            <p className="eyebrow">Before you put money down</p>
            <h2>Clear answers. No build-call fog.</h2>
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

      <section className="dfy-final">
        <div className="final-grid" aria-hidden="true" />
        <div className="site-shell dfy-final-inner">
          <Image src="/images/skool-source/ecom-sa-icon.jpg" alt="ECOM SA" width={68} height={68} unoptimized />
          <p>THE TUTORIAL TAB CAN STAY CLOSED.</p>
          <h2>Send the product.<br /><em>Get the finished store.</em></h2>
          <div className="dfy-final-actions">
            <a className="button button-primary" href="#packages">Choose your build ↑</a>
            <a href={ADS_CHECKOUT_ALT} target="_blank" rel="noopener noreferrer">Already own a store? Get five ads ↗</a>
          </div>
        </div>
      </section>

      <footer>
        <div className="site-shell footer-layout">
          <a className="brand" href="/" aria-label="ECOM SA home">
            <Image src="/images/skool-source/ecom-sa-icon.jpg" alt="" width={32} height={32} unoptimized />
            <span>ECOM <b>SA</b></span>
          </a>
          <p>Done For You is fulfilled by Done4U E-Commerce.</p>
          <a className="footer-link" href="/">Back to ECOM SA ↗</a>
        </div>
      </footer>

      <div className="dfy-mobile-cta">
        <div><strong>From R1,999</strong><span>once-off</span></div>
        <a href="#packages">Choose your build ↓</a>
      </div>
    </main>
  );
}
