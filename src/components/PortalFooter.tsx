import React from "react";
import Link from "next/link";
import { Phone, MapPin, MessageCircle } from "lucide-react";
import { AkhiLogo } from "@/components/AkhiLogo";
import { FacebookIcon } from "@/components/FacebookIcon";
import { CATEGORIES } from "@/lib/categories";
import { formatTelHref, formatWhatsAppHref, toBengaliNumber } from "@/lib/bengali";
import { FACEBOOK_PAGE_URL } from "@/lib/site";

interface PortalFooterProps {
  brandName?: string;
  contactPhone?: string;
  contactWhatsapp?: string;
  contactLocation?: string;
}

export function PortalFooter({
  brandName = "আখি পোল্ট্রি ফার্ম",
  contactPhone = "+8801733919156",
  contactWhatsapp = "8801733919156",
  contactLocation = "জলমাছমারি, শিবগঞ্জ, চাঁপাই নবাবগঞ্জ, 6340",
}: PortalFooterProps) {
  return (
    <footer className="mt-auto border-t-4 border-orange-600 bg-slate-950 text-slate-300">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-10 sm:px-6 md:grid-cols-3">
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <AkhiLogo size={40} variant="light" />
            <div>
              <div className="font-heading text-lg font-bold text-white">{brandName}</div>
              <div className="text-xs font-semibold text-orange-400">
                পোল্ট্রি সংবাদ ও দৈনিক বাজারদর
              </div>
            </div>
          </div>
          <p className="text-sm leading-relaxed text-slate-400">
            বিশ্বস্ত তথ্য, সঠিক বিশ্লেষণ এবং খামারির সাফল্যে নিবেদিত বাংলাদেশের পোল্ট্রি নিউজ পোর্টাল ও খামারি তথ্যকেন্দ্র।
          </p>
        </div>

        <div>
          <h2 className="mb-3 text-sm font-bold text-white">সংবাদের বিভাগসমূহ</h2>
          <ul className="grid grid-cols-2 gap-2 text-sm">
            {CATEGORIES.map((cat) => (
              <li key={cat.key}>
                <Link
                  href={`/category/${cat.slug}`}
                  className="hover:text-orange-400"
                >
                  {cat.labelBn}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-2.5 text-sm">
          <h2 className="mb-3 text-sm font-bold text-white">যোগাযোগ ও সেবা</h2>
          <div className="flex items-center gap-2 text-slate-300">
            <MapPin className="h-4 w-4 text-orange-400" aria-hidden="true" />
            <span>{contactLocation}</span>
          </div>
          <div className="flex items-center gap-2 text-slate-300">
            <Phone className="h-4 w-4 text-orange-400" aria-hidden="true" />
            <a href={formatTelHref(contactPhone)} className="hover:text-orange-400">
              {contactPhone}
            </a>
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <a
              href={formatWhatsAppHref(contactWhatsapp)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-600"
            >
              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>হোয়াটসঅ্যাপ: {contactPhone}</span>
            </a>
            <a
              href={FACEBOOK_PAGE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1877F2] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#166FE5]"
            >
              <FacebookIcon className="h-3.5 w-3.5" />
              <span>ফেসবুক পেজ</span>
            </a>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-800 bg-black/50">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-slate-500 sm:px-6">
          <span>
            © {toBengaliNumber(new Date().getFullYear())} {brandName}। সর্বস্বত্ব সংরক্ষিত।
          </span>
          <Link href="/admin" className="hover:text-slate-300">
            এডিটর লগইন
          </Link>
        </div>
      </div>
    </footer>
  );
}
