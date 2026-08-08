import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://ecomsa.store"),
  title: "Ecom SA | AI builds the store. You launch in 21 days.",
  description:
    "AI helps build your Shopify store, product copy, creatives and ads. Real operators inspect every step before you spend. Built for South Africa. $45 / R750 per month.",
  keywords: [
    "ecom SA",
    "South Africa ecommerce",
    "AI store builder",
    "Shopify South Africa",
    "ecommerce mentorship South Africa",
  ],
  icons: {
    icon: "/favicon.png",
    apple: "/favicon.png",
  },
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "AI builds the store. You launch in 21 days.",
    description:
      "Product direction, Shopify build, copy, creatives and ads—with real operators checking every step.",
    url: "/",
    images: [
      {
        url: "/og.png",
        width: 1536,
        height: 1024,
        alt: "Ecom SA. Your first sale in 21 days, enforced.",
      },
    ],
    type: "website",
    locale: "en_ZA",
    siteName: "ecom SA",
  },
  twitter: {
    card: "summary_large_image",
    title: "AI builds the store. You launch in 21 days.",
    description:
      "Product direction, Shopify build, copy, creatives and ads—with real operators checking every step.",
    images: ["/og.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-ZA">
      <body>{children}</body>
    </html>
  );
}
