import type { Metadata } from "next";
import "./globals.css";
import MetaPixel from "./meta-pixel";

export const metadata: Metadata = {
  metadataBase: new URL("https://joinecomsa.co.za"),
  title: "Ecom SA | Can you make your first sale in 7 days?",
  description:
    "It is possible, not guaranteed. Build with AI guidance, a 21-day operating system and live operator support made for South Africa. $45 / R750 per month.",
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
  verification: {
    other: {
      "facebook-domain-verification": "0msmmw8u8vxii731odsezg77r9om7b",
    },
  },
  openGraph: {
    title: "Can you make your first sale in 7 days? Yes.",
    description:
      "Not a guarantee. AI-guided store building, a 21-day system and live operator support give you a legitimate shot.",
    url: "/",
    images: [
      {
        url: "/og.png",
        width: 1536,
        height: 1024,
        alt: "Can you make your first sale in 7 days? Ecom SA.",
      },
    ],
    type: "website",
    locale: "en_ZA",
    siteName: "ecom SA",
  },
  twitter: {
    card: "summary_large_image",
    title: "Can you make your first sale in 7 days? Yes.",
    description:
      "Not a guarantee. AI-guided store building, a 21-day system and live operator support give you a legitimate shot.",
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
      <body>
        <MetaPixel />
        {children}
      </body>
    </html>
  );
}
