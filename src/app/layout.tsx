import type { Metadata, Viewport } from "next";
import {
  Hind_Siliguri,
  Noto_Sans_Bengali,
  Noto_Serif_Bengali,
  Tiro_Bangla,
} from "next/font/google";
import { getSiteUrl } from "@/lib/site";
import "./globals.css";

const notoSerifBengali = Noto_Serif_Bengali({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-noto-serif-bengali",
  display: "swap",
});

const tiroBangla = Tiro_Bangla({
  subsets: ["bengali", "latin"],
  weight: "400",
  variable: "--font-tiro-bangla",
  display: "swap",
});

const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-hind-siliguri",
  display: "swap",
});

const notoSansBengali = Noto_Sans_Bengali({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-bengali",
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
    "বাংলাদেশের নির্ভরযোগ্য পোল্ট্রি নিউজ পোর্টাল — দৈনিক ডিম ও মুরগির পাইকারি বাজারদর, খামারি সফলতার গল্প, রোগ ও পরামর্শ এবং সরকারি উদ্যোগ।",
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
  themeColor: "#065F46",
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
      className={`${notoSerifBengali.variable} ${tiroBangla.variable} ${hindSiliguri.variable} ${notoSansBengali.variable} h-full antialiased`}
    >
      <body
        suppressHydrationWarning
        className="min-h-full flex flex-col bg-[#F8FAFC] text-[#0F172A] selection:bg-orange-100 selection:text-orange-900"
      >
        {children}
      </body>
    </html>
  );
}
