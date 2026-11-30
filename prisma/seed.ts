import { PrismaClient, ArticleCategory } from "@prisma/client";
import bcrypt from "bcryptjs";
import { formatBengaliDate } from "../src/lib/bengali";

const prisma = new PrismaClient();

async function main() {
  const isProd = process.env.NODE_ENV === "production";
  if (isProd && !process.env.ADMIN_PASSWORD) {
    throw new Error(
      "ADMIN_PASSWORD environment variable must be explicitly set when seeding in production."
    );
  }
  if (isProd && !process.env.ADMIN_EMAIL) {
    throw new Error(
      "ADMIN_EMAIL environment variable must be explicitly set when seeding in production."
    );
  }

  const adminEmail = (process.env.ADMIN_EMAIL || "admin@akhipoultry.com").trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || "AkhiPoultry@2026";
  const adminName = process.env.ADMIN_NAME || "আখি পোল্ট্রি এডিটর";

  const passwordHash = await bcrypt.hash(adminPassword, 12);

  await prisma.adminUser.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      name: adminName,
      passwordHash,
      role: "ADMIN",
    },
  });

  await prisma.studioSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      brandName: "আখি পোল্ট্রি ফার্ম",
      brandTagline: "পোল্ট্রি সংবাদ ও দৈনিক বাজারদর",
      badge1Text: "বিশ্বস্ত তথ্য",
      badge2Text: "সঠিক বিশ্লেষণ",
      badge3Text: "খামারির সাফল্য",
      defaultPillText: "বিস্তারিত কমেন্টে",
      promoTitle: "আখি পোল্ট্রি ফার্ম — মানসম্মত বাচ্চা, ফিড ও খামারি সেবা",
      promoDescription:
        "একদিনের সুস্থ ব্রয়লার ও সোনালী বাচ্চা, বিশ্বস্ত ফিড পরামর্শ এবং দৈনিক পাইকারি ডিম ও মুরগি সরবরাহে আখি পোল্ট্রি ফার্ম আপনার নির্ভরযোগ্য সহযোগী।",
      contactPhone: "+8801733919156",
      contactWhatsapp: "8801733919156",
      contactLocation: "জলমাছমারি, শিবগঞ্জ, চাঁপাই নবাবগঞ্জ, 6340",
    },
  });

  const now = new Date();
  const todayLabel = formatBengaliDate(now);

  // Deactivate old sample rates if re-seeding cleanly, or upsert default today's rate
  const existingRate = await prisma.marketRate.findFirst({
    where: { isActive: true },
  });

  if (!existingRate) {
    await prisma.marketRate.create({
      data: {
        rateDate: now,
        dateLabelBn: todayLabel,
        redEggPrice: "১১.৫০",
        redEggRetailPrice: "১২.৫০",
        whiteEggPrice: "১১.০০",
        whiteEggRetailPrice: "১২.০০",
        eggUnit: "টাকা / পিস",
        broilerPrice: "১৭৫ - ১৮০",
        broilerRetailPrice: "১৯৫ - ২০০",
        sonaliPrice: "২৯৫ - ৩১০",
        sonaliRetailPrice: "৩২০ - ৩৩৫",
        cockPrice: "২৬০ - ২৭৫",
        cockRetailPrice: "২৮৫ - ৩০০",
        chickenUnit: "টাকা / কেজি",
        marketLocation: "তেজগাঁও, কাপ্তানবাজার ও সারাদেশের গড়",
        note: "সরবরাহ স্বাভাবিক থাকায় ব্রয়লার ও ডিমের পাইকারি ও খুচরা বাজারদর গত দিনের তুলনায় স্থিতিশীল রয়েছে।",
        isActive: true,
      },
    });
  }

  const sampleArticles = [
    {
      title: "শীতের আগে ব্রয়লার ও ফিডের বাজারে স্বস্তি, উৎপাদন খরচ কমার আশা খামারিদের",
      photocardLine1: "শীতের আগে ব্রয়লার ও ফিডের বাজারে স্বস্তি,",
      photocardLine2: "উৎপাদন খরচ কমার আশা খামারিদের",
      photocardSubtitle: "পোল্ট্রি শিল্প সংশ্লিষ্টদের বাজার মূল্যায়ন",
      slug: "winter-broiler-feed-market-relief-farmers",
      excerpt:
        "আন্তর্জাতিক বাজারে ভুট্টা ও সয়াবিন মিলের দাম কিছুটা কমায় দেশের পোল্ট্রি ফিডের বাজারে স্থিতিশীলতা ফিরতে শুরু করেছে। এতে প্রান্তিক ব্রয়লার খামারিদের উৎপাদন খরচ কমবে বলে আশা করা হচ্ছে।",
      content: `<p>আসন্ন শীত মৌসুমকে সামনে রেখে দেশের পোল্ট্রি খাতে ধীরে ধীরে স্বস্তি ফিরতে শুরু করেছে। সাম্প্রতিক সময়ে আন্তর্জাতিক বাজারে পোল্ট্রি খাদ্যের প্রধান কাঁচামাল ভুট্টা এবং সয়াবিন মিলের আমদানি মূল্য কিছুটা সহনীয় পর্যায়ে আসায় দেশের ফিড মিলগুলো দাম সমন্বয়ের ইঙ্গিত দিয়েছে।</p>
<h2>উৎপাদন খরচে ইতিবাচক প্রভাব</h2>
<p>গাজীপুর, নরসিংদী ও ময়মনসিংহের একাধিক প্রান্তিক খামারির সঙ্গে কথা বলে জানা গেছে, গত কয়েক মাসে একদিনের বাচ্চা ও ফিডের বাড়তি দামের কারণে অনেকেই খামার সাময়িকভাবে বন্ধ রেখেছিলেন। বর্তমানে প্রতি কেজি ব্রয়লার উৎপাদনে যে ব্যয় হচ্ছে, বাজারদর স্থিতিশীল থাকলে খামারিরা ন্যায্য মুনাফা ঘরে তুলতে পারবেন।</p>
<blockquote>“ফিডের মান ঠিক রেখে দাম কেজিতে ২ থেকে ৩ টাকা কমানো গেলে ছোট ও মাঝারি খামারিরা আবারও পুরোদমে উৎপাদনে ফিরতে পারবেন।” — আখি পোল্ট্রি ফার্ম বিশ্লেষণ ডেস্ক</blockquote>
<h2>বাচ্চা ও সরবরাহ পরিস্থিতি</h2>
<p>হ্যাচারি মালিকদের সংগঠন জানিয়েছে, শীতের শুরুতে আবহাওয়া অনুকূলে থাকায় বাচ্চার মৃত্যুহার তুলনামূলক কম থাকে। ফলে আগামী দুই মাসে বাজারে মাংস ও ডিমের সরবরাহ আরও বাড়বে এবং ভোক্তা পর্যায়েও দাম সহনীয় থাকবে বলে আশা করা যাচ্ছে।</p>`,
      category: ArticleCategory.POULTRY_NEWS,
      sourceName: "সমকাল",
      sourceUrl: "https://samakal.com",
      featuredImage: "/images/seed/broiler-farm-bd.jpg",
      imageCaption: "গাজীপুরের একটি আধুনিক খোলা-শেড বাণিজ্যিক ব্রয়লার খামার • ছবি: আখি পোল্ট্রি ডেস্ক",
      published: true,
      featured: true,
      readingTimeMinutes: 3,
      publishedAt: new Date(now.getTime() - 1000 * 60 * 60 * 2),
    },
    {
      title: "সপ্তাহের ব্যবধানে ডিমের পাইকারি দরে স্থিতিশীলতা, সরবরাহ বেড়েছে তেজগাঁও আড়তে",
      photocardLine1: "ডিমের পাইকারি দরে স্থিতিশীলতা,",
      photocardLine2: "সরবরাহ বেড়েছে তেজগাঁও আড়তে",
      photocardSubtitle: "ঢাকা ও আঞ্চলিক ডিমের বাজার প্রতিবেদন",
      slug: "egg-wholesale-rate-stability-tejgaon",
      excerpt:
        "টানা কয়েক দিনের অস্থিরতার পর রাজধানীর তেজগাঁও ও কাপ্তানবাজার ডিমের আড়তে সরবরাহ বেড়েছে। লাল ডিম প্রতি পিস পাইকারি ১১.৫০ টাকা এবং সাদা ডিম ১১ টাকায় বেচাকেনা হচ্ছে।",
      content: `<p>রাজধানী ঢাকার প্রধান ডিমের পাইকারি কেন্দ্র তেজগাঁও আড়ত ও কাপ্তানবাজারে গত কয়েক দিনের তুলনায় ডিমের সরবরাহ উল্লেখযোগ্য হারে বেড়েছে। টাঙ্গাইল, কিশোরগঞ্জ, পাবনা ও গাজীপুর অঞ্চলের বড় লেয়ার খামারগুলো থেকে নিয়মিত ট্রাক ঢোকায় দামে স্থিতিশীলতা এসেছে।</p>
<h2>আজকের পাইকারি চিত্র</h2>
<p>আড়তদারদের দেওয়া তথ্যমতে, আজ লাল ডিম প্রতি ১০০ পিস ১,১৫০ টাকা (প্রতি পিস ১১.৫০ টাকা) এবং সাদা ডিম প্রতি ১০০ পিস ১,১০০ টাকা (প্রতি পিস ১১.০০ টাকা) দরে পাইকারি বিক্রি হয়েছে। খুচরা বাজারেও এর ইতিবাচক প্রভাব পড়তে শুরু করেছে।</p>
<ul>
  <li><strong>লাল ডিম (পাইকারি):</strong> ১১.৫০ টাকা / পিস</li>
  <li><strong>সাদা ডিম (পাইকারি):</strong> ১১.০০ টাকা / পিস</li>
  <li><strong>ব্রয়লার মুরগি (পাইকারি):</strong> ১৭৫ – ১৮০ টাকা / কেজি</li>
  <li><strong>সোনালী মুরগি (পাইকারি):</strong> ২৯৫ – ৩১০ টাকা / কেজি</li>
</ul>
<p>ব্যবসায়ীরা বলছেন, শীতকালে ডিম সংরক্ষণ সহজ হওয়ায় এবং পরিবহন ব্যবস্থা স্বাভাবিক থাকায় আগামী সপ্তাহেও বাজারে অস্থিরতা তৈরি হওয়ার আশঙ্কা কম।</p>`,
      category: ArticleCategory.MARKET_RATE,
      sourceName: "বাসস",
      sourceUrl: "https://www.bssnews.net",
      featuredImage: "/images/seed/egg-wholesale-market.jpg",
      imageCaption: "তেজগাঁও পাইকারি আড়তে লাল ও সাদা ডিমের সরবরাহ • ছবি: সংগৃহীত",
      published: true,
      featured: false,
      readingTimeMinutes: 2,
      publishedAt: new Date(now.getTime() - 1000 * 60 * 60 * 6),
    },
    {
      title: "গাজীপুরে আধুনিক সোনালী মুরগির খামারে বছরে ১৮ লাখ টাকা মুনাফা তরিকুলের",
      photocardLine1: "আধুনিক সোনালী মুরগির খামারে",
      photocardLine2: "বছরে ১৮ লাখ টাকা মুনাফা তরিকুলের",
      photocardSubtitle: "সফল খামারি উদ্যোক্তা • শ্রীপুর, গাজীপুর",
      slug: "gazipur-sonali-poultry-farmer-success",
      excerpt:
        "সঠিক বায়োসিকিউরিটি, তুষের শুকনো লিটার ব্যবস্থাপনা এবং নির্ধারিত ভ্যাকসিন সূচি মেনে ৫ হাজার সোনালী মুরগি পালন করে সফল উদাহরণ তৈরি করেছেন গাজীপুরের তরুণ খামারি তরিকুল ইসলাম।",
      content: `<p>চাকরির পেছনে না ছুটে নিজ গ্রামে পোল্ট্রি খামার গড়ে তুলে স্বাবলম্বী হয়েছেন গাজীপুরের শ্রীপুরের তরুণ উদ্যোক্তা তরিকুল ইসলাম। মাত্র ৮০০ মুরগি নিয়ে শুরু করা তাঁর খামারে এখন প্রতি ব্যাচে ৫ হাজারের বেশি সোনালী মুরগি লালন-পালন করা হয়।</p>
<h2>সফলতার মূল কৌশল কী?</h2>
<p>তরিকুল জানান, সোনালী মুরগিতে লাভ করতে হলে প্রথম দিন থেকেই বাচ্চার মান যাচাই এবং লিটার ব্যবস্থাপনায় সর্বোচ্চ গুরুত্ব দিতে হয়। তুষ শুকনো রাখা, শেডের দুই পাশে পর্যাপ্ত বায়ু চলাচল এবং অপ্রয়োজনীয় অ্যান্টিবায়োটিক পরিহার করাই তাঁর সাফল্যের মূল সূত্র।</p>
<blockquote>“রোগ হওয়ার পর চিকিৎসার চেয়ে রোগ প্রতিরোধে খরচ অনেক কম। বায়োসিকিউরিটি ঠিক থাকলে মুরগির মৃত্যুহার ২ শতাংশের নিচে রাখা সম্ভব।” — তরিকুল ইসলাম</blockquote>
<h3>নতুন খামারিদের জন্য পরামর্শ</h3>
<ul>
  <li>বিশ্বস্ত হ্যাচারি থেকে সুস্থ ও সমান ওজনের একদিনের বাচ্চা সংগ্রহ করুন।</li>
  <li>খামারে প্রবেশের আগে জীবাণুনাশক ফুটবাথ ব্যবহার বাধ্যতামূলক করুন।</li>
  <li>প্রতিদিনের খাদ্য গ্রহণ ও ওজন বৃদ্ধির হিসাব খাতায় সংরক্ষণ করুন।</li>
</ul>`,
      category: ArticleCategory.FARMER_STORY,
      sourceName: "প্রথম আলো",
      sourceUrl: "https://www.prothomalo.com",
      featuredImage: "/images/seed/sonali-farmer-success.jpg",
      imageCaption: "নিজ খামারে সোনালী মুরগি পরিচর্যায় ব্যস্ত উদ্যোক্তা তরিকুল ইসলাম",
      published: true,
      featured: false,
      readingTimeMinutes: 3,
      publishedAt: new Date(now.getTime() - 1000 * 60 * 60 * 14),
    },
    {
      title: "শীতকালে বাচ্চার ব্রুডিং ও রানীক্ষেত প্রতিরোধে প্রাণিসম্পদ অধিদপ্তরের ৬ দফা পরামর্শ",
      photocardLine1: "শীতে বাচ্চার ব্রুডিং ও রোগ প্রতিরোধে",
      photocardLine2: "প্রাণিসম্পদ অধিদপ্তরের ৬ দফা পরামর্শ",
      photocardSubtitle: "ভেটেরিনারি বিশেষজ্ঞ ও খামারি সতর্কবার্তা",
      slug: "winter-brooding-biosecurity-vet-advisory",
      excerpt:
        "তাপমাত্রা কমে যাওয়ায় ব্রুডিং ঘরে সঠিক উষ্ণতা বজায় রাখা, অ্যামোনিয়া গ্যাস নিয়ন্ত্রণ এবং সময়মতো বিসিআরডিভি ভ্যাকসিন প্রয়োগে খামারিদের জন্য জরুরি নির্দেশনা দিয়েছেন বিশেষজ্ঞরা।",
      content: `<p>রাত ও ভোরের দিকে তাপমাত্রা দ্রুত কমে যাওয়ায় দেশের পোল্ট্রি খামারগুলোতে ঠান্ডাজনিত শ্বাসতন্ত্রের রোগ, সিআরডি এবং রানীক্ষেতের ঝুঁকি বাড়তে থাকে। এই সময়ে ছোট বাচ্চা এবং বড় লেয়ার-সোনালী মুরগি সুরক্ষায় জরুরি ৬ দফা পরামর্শ দিয়েছেন প্রাণিসম্পদ ভেটেরিনারি কর্মকর্তারা।</p>
<h2>খামারিদের করণীয় ৬ দফা</h2>
<ol>
  <li><strong>ব্রুডিং তাপমাত্রা নিশ্চিত করা:</strong> প্রথম সপ্তাহে ব্রুডার চিক গার্ডের ভেতরে ৯২–৯৫ ডিগ্রি ফারেনহাইট তাপমাত্রা বজায় রাখুন।</li>
  <li><strong>পর্দা ব্যবস্থাপনা:</strong> রাতের ঠান্ডা বাতাস ঠেকাতে ত্রিপল বা পলিথিনের পর্দা নামিয়ে রাখুন, তবে জমে থাকা অ্যামোনিয়া বের করতে দুপুরে ওপরের অংশে ২–৩ ইঞ্চি ফাঁকা রাখুন।</li>
  <li><strong>লিটার শুকনো রাখা:</strong> পানির পাত্র থেকে পানি পড়ে তুষ ভিজে গেলে সঙ্গে সঙ্গে বদলে দিন।</li>
  <li><strong>সময়মতো ভ্যাকসিন:</strong> ৫–৭ দিন বয়সে বিসিআরডিভি (চোখে ফোঁটা) এবং ১৪ দিন বয়সে গামবোরো টিকা নিশ্চিত করুন।</li>
  <li><strong>কুসুম গরম পানি ও ভিটামিন সি:</strong> ভোরে বাচ্চাকে ঠান্ডা পানির বদলে হালকা কুসুম গরম পানি ও ইলেকট্রোলাইট সরবরাহ করুন।</li>
  <li><strong>চিকিৎসকের পরামর্শ:</strong> যেকোনো লক্ষণ দেখা দিলে নিকটস্থ উপজেলা প্রাণিসম্পদ দপ্তরের ভেটেরিনারি সার্জনের পরামর্শ নিন।</li>
</ol>`,
      category: ArticleCategory.DISEASE_ADVICE,
      sourceName: "এগ্রিকালচার নিউজ",
      sourceUrl: "https://agrinews24.com",
      featuredImage: "/images/seed/poultry-vet-advisory.jpg",
      imageCaption: "খামারে বাচ্চার স্বাস্থ্য ও খাদ্যের মান পরীক্ষা করছেন ভেটেরিনারি চিকিৎসক",
      published: true,
      featured: false,
      readingTimeMinutes: 3,
      publishedAt: new Date(now.getTime() - 1000 * 60 * 60 * 24),
    },
  ];

  for (const article of sampleArticles) {
    await prisma.article.upsert({
      where: { slug: article.slug },
      update: {
        title: article.title,
        photocardLine1: article.photocardLine1,
        photocardLine2: article.photocardLine2,
        photocardSubtitle: article.photocardSubtitle,
        excerpt: article.excerpt,
        content: article.content,
        category: article.category,
        sourceName: article.sourceName,
        sourceUrl: article.sourceUrl,
        featuredImage: article.featuredImage,
        imageCaption: article.imageCaption,
        published: article.published,
        featured: article.featured,
        readingTimeMinutes: article.readingTimeMinutes,
        publishedAt: article.publishedAt,
      },
      create: article,
    });
  }

  console.log("Seeded Akhi Poultry Farm database cleanly (4 articles, today's market rates, admin user, studio settings).");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
