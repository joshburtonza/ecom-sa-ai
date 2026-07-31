import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ecom SA — AI commerce, built for South Africa",
  description:
    "Build and run your online store with an AI team for product discovery, Shopify, creative, ads, numbers and operations—built for South Africa.",
  keywords: [
    "ecom SA",
    "South Africa ecommerce",
    "AI store builder",
    "Shopify South Africa",
    "AI ecommerce platform",
  ],
  icons: {
    icon: "/favicon.png",
    apple: "/favicon.png",
  },
  openGraph: {
    title: "ecom SA — Let AI lift the load",
    description:
      "South Africa's AI commerce operating system—from first product to final parcel.",
    type: "website",
    locale: "en_ZA",
    siteName: "ecom SA",
  },
  twitter: {
    card: "summary",
    title: "ecom SA — Let AI lift the load",
    description:
      "South Africa's AI commerce operating system—from first product to final parcel.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-ZA">
      <body className={`${geistSans.variable} ${geistMono.variable}`}>
        {children}
      </body>
    </html>
  );
}
