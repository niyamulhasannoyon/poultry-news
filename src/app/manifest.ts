import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "আখি পোল্ট্রি ফার্ম — পোল্ট্রি সংবাদ ও দৈনিক বাজারদর",
    short_name: "আখি পোল্ট্রি",
    description:
      "বাংলাদেশের নির্ভরযোগ্য পোল্ট্রি নিউজ পোর্টাল — দৈনিক ডিম ও মুরগির পাইকারি ও খুচরা বাজারদর, খামারি সফলতার গল্প এবং বিশেষজ্ঞ পরামর্শ।",
    start_url: "/",
    display: "standalone",
    background_color: "#F8FAFC",
    theme_color: "#065F46",
    lang: "bn",
    icons: [
      {
        src: "/icon.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/images/akhi-logo-mark.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
