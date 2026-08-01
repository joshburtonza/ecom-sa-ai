import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ecom SA — Build the store. Get real help.",
  description:
    "South Africa's AI-powered ecommerce mentorship: a structured 21-day store build, real reviews, weekly support and practical AI tools.",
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
  openGraph: {
    title: "Ecom SA — Build the store. Get real help.",
    description:
      "A structured 21-day ecommerce build with real mentorship and AI leverage, built for South Africa.",
    images: [
      {
        url: "/images/ecom-sa-social-card.png",
        width: 1536,
        height: 1024,
        alt: "Ecom SA - Build the store. Get real help.",
      },
    ],
    type: "website",
    locale: "en_ZA",
    siteName: "ecom SA",
  },
  twitter: {
    card: "summary_large_image",
    title: "Ecom SA — Build the store. Get real help.",
    description:
      "A structured 21-day ecommerce build with real mentorship and AI leverage, built for South Africa.",
    images: ["/images/ecom-sa-social-card.png"],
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
