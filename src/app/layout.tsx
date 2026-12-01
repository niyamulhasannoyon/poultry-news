import React, { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Hind_Siliguri, Noto_Serif_Bengali } from "next/font/google";
import { getSiteUrl } from "@/lib/site";
import { COLOR_SCHEME_INIT_SCRIPT } from "@/lib/theme";
import { VisitorTracker } from "@/components/VisitorTracker";
import "./globals.css";

const notoSerifBengali = Noto_Serif_Bengali({
  subsets: ["bengali", "latin"],
  weight: ["400", "600", "700"],
  variable: "--font-noto-serif-bengali",
  display: "swap",
});

const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  weight: ["500", "600", "700"],
  variable: "--font-hind-siliguri",
  display: "swap",
});

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "আখি পোল্ট্রি ফার্ম — পোল্ট্রি সংবাদ ও দৈনিক বাজারদর",
    template: "%s | আখি পোল্ট্রি ফার্ম",
  },
  description:
    "বাংলাদেশের নির্ভরযোগ্য পোল্ট্রি নিউজ পোর্টাল — দৈনিক ডিম ও মুরগির পাইকারি ও খুচরা বাজারদর, খামারি সফলতার গল্প, রোগ ও পরামর্শ এবং সরকারি উদ্যোগ।",
  verification: {
    google: "4mbgGQs3PoTcMTbCYLFypmE_u9bbwfwW4_F85kWGmXA",
  },
  alternates: {
    types: {
      "application/rss+xml": "/rss.xml",
    },
  },
  openGraph: {
    type: "website",
    locale: "bn_BD",
    siteName: "আখি পোল্ট্রি ফার্ম",
    title: "আখি পোল্ট্রি ফার্ম — পোল্ট্রি সংবাদ ও দৈনিক বাজারদর",
    description:
      "বাংলাদেশের নির্ভরযোগ্য পোল্ট্রি নিউজ পোর্টাল — দৈনিক ডিম ও মুরগির পাইকারি বাজারদর, খামারি গল্প ও বিশেষজ্ঞ পরামর্শ।",
    images: [
      {
        url: "/images/akhi-logo-og.png",
        width: 1200,
        height: 630,
        alt: "আখি পোল্ট্রি ফার্ম — সংবাদ ও খামার সেবা",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    images: ["/images/akhi-logo-og.png"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#065F46" },
    { media: "(prefers-color-scheme: dark)", color: "#064E3B" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="bn"
      suppressHydrationWarning
      className={`${notoSerifBengali.variable} ${hindSiliguri.variable} h-full antialiased`}
    >
      <head>
        <meta name="color-scheme" content="light dark" suppressHydrationWarning />
        <script
          dangerouslySetInnerHTML={{
            __html: COLOR_SCHEME_INIT_SCRIPT,
          }}
        />
      </head>
      <body
        suppressHydrationWarning
        className="min-h-full flex flex-col bg-[#F8FAFC] text-[#0F172A] selection:bg-orange-100 selection:text-orange-900 dark:bg-[#0B1120] dark:text-slate-100 dark:selection:bg-orange-900/50 dark:selection:text-orange-100"
      >
        <Suspense fallback={null}>
          <VisitorTracker />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
