/** Cloudflare Worker entry point for the vinext-starter template. */
import { handleImageOptimization, DEFAULT_DEVICE_SIZES, DEFAULT_IMAGE_SIZES } from "vinext/server/image-optimization";
import handler from "vinext/server/app-router-entry";

// ── ESA Mastermind funnel proxy ─────────────────────────────────────────────
// The booking funnel is a separate Next.js app (clients/ecom-sa/funnel)
// deployed on Vercel with basePath "/mastermind", so /mastermind/* paths pass
// through unchanged. This constant is the funnel's production origin.
const FUNNEL_ORIGIN = "https://esa-funnel.vercel.app";
const CANONICAL_ORIGIN = "https://ecomsa.store";

interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  IMAGES: {
    input(stream: ReadableStream): {
      transform(options: Record<string, unknown>): {
        output(options: { format: string; quality: number }): Promise<{ response(): Response }>;
      };
    };
  };
}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

// Image security config. SVG sources with .svg extension auto-skip the
// optimization endpoint on the client side (served directly, no proxy).
// To route SVGs through the optimizer (with security headers), set
// dangerouslyAllowSVG: true in next.config.js and uncomment below:
// const imageConfig: ImageConfig = { dangerouslyAllowSVG: true };

const worker = {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    // Keep every public page on the branded domain while preserving its route.
    const isLocalDevelopment =
      url.hostname === "localhost" ||
      url.hostname === "127.0.0.1" ||
      url.hostname === "[::1]";
    if (!isLocalDevelopment && url.origin !== CANONICAL_ORIGIN) {
      return Response.redirect(
        new URL(url.pathname + url.search, CANONICAL_ORIGIN).toString(),
        308,
      );
    }

    // The Webinars section is now Masterminds — keep old links alive.
    if (url.pathname === "/webinars" || url.pathname.startsWith("/webinars/")) {
      return Response.redirect(new URL("/masterminds", url.origin).toString(), 301);
    }

    // Serve the Mastermind landing page from this site while preserving the
    // separate booking funnel for checkout and its supporting routes.
    if (url.pathname === "/mastermind") {
      return env.ASSETS.fetch(
        new Request(new URL("/mastermind/index.html", request.url)),
      );
    }

    // The booking funnel remains responsible for checkout and related routes.
    if (url.pathname.startsWith("/mastermind/")) {
      const target = new URL(url.pathname + url.search, FUNNEL_ORIGIN);
      const headers = new Headers(request.headers);
      // Tell the funnel which public host it is being served as…
      headers.set("x-forwarded-host", new URL(CANONICAL_ORIGIN).host);
      // …and which visitor this really is (Cloudflare's edge IP would
      // otherwise be all the funnel sees).
      const clientIp = request.headers.get("cf-connecting-ip");
      if (clientIp) headers.set("x-real-ip", clientIp);
      return fetch(
        new Request(target.toString(), {
          method: request.method,
          headers,
          body: request.body,
          redirect: "manual",
        }),
      );
    }

    if (url.pathname === "/_vinext/image") {
      const allowedWidths = [...DEFAULT_DEVICE_SIZES, ...DEFAULT_IMAGE_SIZES];
      return handleImageOptimization(request, {
        fetchAsset: (path) => env.ASSETS.fetch(new Request(new URL(path, request.url))),
        transformImage: async (body, { width, format, quality }) => {
          const result = await env.IMAGES.input(body).transform(width > 0 ? { width } : {}).output({ format, quality });
          return result.response();
        },
      }, allowedWidths);
    }

    return handler.fetch(request, env, ctx);
  },
};

export default worker;
