import type { Metadata } from "next";

/* The Webinars section became Masterminds (Josh, 15 Aug 2026). The Cloudflare
   worker 301s /webinars before this page is ever reached; this stub only
   exists so a worker-less render (local dev, direct origin hit) still lands
   people in the right place instead of 404ing old links. */

export const metadata: Metadata = {
  title: "ECOM SA Masterminds",
  robots: { index: false },
};

export default function WebinarsMovedPage() {
  return (
    <main className="webinar-page" id="top">
      <meta httpEquiv="refresh" content="0;url=/masterminds" />
      <section className="section-pad">
        <div className="site-shell">
          <p>
            Webinars are now called Masterminds. If you are not redirected,{" "}
            <a href="/masterminds">continue to the Masterminds page</a>.
          </p>
        </div>
      </section>
    </main>
  );
}
