import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://ecomsa.store"),
  title: "Ecom SA. Your first sale in 21 days, enforced.",
  description:
    "AI builds your store, we inspect it before ads go on, and your numbers get reviewed live every Wednesday. Built for South African operators. $45 / R750 per month.",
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
    title: "Ecom SA. Your first sale in 21 days, enforced.",
    description:
      "AI builds your store. We inspect it before ads go on. Your numbers get reviewed live every Wednesday.",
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
    title: "Ecom SA. Your first sale in 21 days, enforced.",
    description:
      "AI builds your store. We inspect it before ads go on. Your numbers get reviewed live every Wednesday.",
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
