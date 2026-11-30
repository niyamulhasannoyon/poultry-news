"use client";

import React from "react";
import { ShieldCheck, TrendingUp, Award } from "lucide-react";
import { AkhiLogo } from "@/components/AkhiLogo";

export type PhotocardTemplate = "news" | "market-rate";
export type PhotocardAspect = "1080x1080" | "1080x1350";

export interface PhotocardNewsData {
  sourceName: string;
  dateLabelBn: string;
  imageUrl: string;
  panX: number; // -50 to 50
  panY: number; // -50 to 50
  zoom: number; // 1 to 2.5
  showPill: boolean;
  pillText: string;
  headlineLine1: string;
  headlineLine2: string;
  subtitle: string;
  line1Size: number;
  line2Size: number;
}

export interface PhotocardMarketData {
  dateLabelBn: string;
  marketLocation: string;
  redEggPrice: string;
  whiteEggPrice: string;
  eggUnit: string;
  broilerPrice: string;
  sonaliPrice: string;
  cockPrice: string;
  chickenUnit: string;
  note: string;
}

export interface PhotocardBrandData {
  brandName: string;
  badge1Text: string;
  badge2Text: string;
  badge3Text: string;
}

interface PhotocardCanvasProps {
  cardRef: React.RefObject<HTMLDivElement | null>;
  template: PhotocardTemplate;
  aspect: PhotocardAspect;
  news: PhotocardNewsData;
  market: PhotocardMarketData;
  brand: PhotocardBrandData;
  onPointerPan?: (dxPct: number, dyPct: number) => void;
}

function resolveCanvasImageUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return "/images/seed/broiler-farm-bd.jpg";
  if (
    trimmed.startsWith("/") ||
    trimmed.startsWith("data:") ||
    trimmed.startsWith("blob:")
  ) {
    return trimmed;
  }
  if (/^https?:\/\//i.test(trimmed)) {
    if (typeof window !== "undefined" && trimmed.startsWith(window.location.origin)) {
      return trimmed;
    }
    return `/api/image-proxy?url=${encodeURIComponent(trimmed)}`;
  }
  return "/images/seed/broiler-farm-bd.jpg";
}

export function PhotocardCanvas({
  cardRef,
  template,
  aspect,
  news,
  market,
  brand,
  onPointerPan,
}: PhotocardCanvasProps) {
  const width = 1080;
  const height = aspect === "1080x1350" ? 1350 : 1080;
  const headerHeight = 76;
  const footerHeight = 104;
  const photoHeight = aspect === "1080x1350" ? 760 : 570;

  const dragStartRef = React.useRef<{ x: number; y: number } | null>(null);

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (!onPointerPan) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = { x: e.clientX, y: e.clientY };
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragStartRef.current || !onPointerPan) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    onPointerPan(dx * 0.25, dy * 0.25);
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (dragStartRef.current) {
      dragStartRef.current = null;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  }

  const displayImageSrc = resolveCanvasImageUrl(news.imageUrl);

  return (
    <div
      ref={cardRef}
      style={{
        width: `${width}px`,
        height: `${height}px`,
        fontFamily:
          "var(--font-noto-serif-bengali), var(--font-tiro-bangla), 'SolaimanLipi', 'Kalpurush', 'Noto Serif Bengali', serif",
        backgroundColor: "#000000",
        color: "#FFFFFF",
        position: "relative",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        userSelect: "none",
      }}
    >
      {/* 1. Top Header Bar — Pure White with Thin Orange Bottom Border */}
      <div
        style={{
          height: `${headerHeight}px`,
          backgroundColor: "#FFFFFF",
          borderBottom: "5px solid #EA580C",
          paddingLeft: "44px",
          paddingRight: "44px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexShrink: 0,
          zIndex: 20,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            fontSize: "30px",
            fontWeight: 700,
            lineHeight: 1.2,
            color: "#0F172A",
          }}
        >
          <span>সোর্স:</span>
          <span style={{ color: "#EA580C" }}>
            {template === "market-rate"
              ? `${brand.brandName} ডেস্ক`
              : news.sourceName || "আখি পোল্ট্রি ডেস্ক"}
          </span>
        </div>

        <div
          style={{
            fontSize: "27px",
            fontWeight: 700,
            lineHeight: 1.2,
            color: "#9A3412",
          }}
        >
          {template === "market-rate" ? market.dateLabelBn : news.dateLabelBn}
        </div>
      </div>

      {/* 2. Main Body: Either News Editorial Template OR Daily Market Rate Template */}
      {template === "news" ? (
        <div
          style={{
            position: "relative",
            flex: 1,
            backgroundColor: "#000000",
            display: "flex",
            flexDirection: "column",
          }}
        >
          {/* Main Photo Frame */}
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            style={{
              position: "relative",
              width: "100%",
              height: `${photoHeight}px`,
              backgroundColor: "#090D16",
              overflow: "hidden",
              flexShrink: 0,
              cursor: onPointerPan ? "grab" : "default",
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={displayImageSrc}
              alt={news.headlineLine1 || "সংবাদ ছবি"}
              crossOrigin="anonymous"
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                objectPosition: "50% 50%",
                transform: `translate(${news.panX}%, ${news.panY}%) scale(${news.zoom})`,
                transformOrigin: "center center",
                display: "block",
                pointerEvents: "none",
              }}
            />

            {/* Smooth lower-third vignette fading into Pure Black */}
            <div
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                bottom: 0,
                height: "52%",
                background:
                  "linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.32) 38%, rgba(0,0,0,0.82) 76%, #000000 100%)",
                pointerEvents: "none",
              }}
            />
          </div>

          {/* Floating Red/Coral Pill Badge overlapping bottom edge of photo */}
          {news.showPill && news.pillText.trim() && (
            <div
              style={{
                position: "absolute",
                top: `${photoHeight - 31}px`,
                left: "50%",
                transform: "translateX(-50%)",
                zIndex: 30,
                backgroundColor: "#DC2626",
                color: "#FFFFFF",
                borderRadius: "9999px",
                padding: "10px 38px",
                fontSize: "27px",
                fontWeight: 700,
                lineHeight: 1.25,
                letterSpacing: "0.01em",
                whiteSpace: "nowrap",
                boxShadow: "0 10px 26px rgba(0, 0, 0, 0.72)",
                border: "2px solid rgba(255, 255, 255, 0.28)",
              }}
            >
              {news.pillText}
            </div>
          )}

          {/* Pure Black Headline Area */}
          <div
            style={{
              flex: 1,
              backgroundColor: "#000000",
              paddingTop: news.showPill ? "48px" : "28px",
              paddingBottom: "22px",
              paddingLeft: "52px",
              paddingRight: "52px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              alignItems: "center",
              textAlign: "center",
              gap: "10px",
            }}
          >
            {news.headlineLine1.trim() && (
              <div
                style={{
                  color: "#FFFFFF",
                  fontSize: `${news.line1Size}px`,
                  fontWeight: 700,
                  lineHeight: 1.28,
                  letterSpacing: "-0.005em",
                }}
              >
                {news.headlineLine1}
              </div>
            )}

            {news.headlineLine2.trim() && (
              <div
                style={{
                  color: "#F97316",
                  fontSize: `${news.line2Size}px`,
                  fontWeight: 700,
                  lineHeight: 1.28,
                  letterSpacing: "-0.005em",
                }}
              >
                {news.headlineLine2}
              </div>
            )}

            {news.subtitle.trim() && (
              <div
                style={{
                  marginTop: "6px",
                  color: "#CBD5E1",
                  fontSize: "26px",
                  fontWeight: 500,
                  lineHeight: 1.35,
                }}
              >
                {news.subtitle}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Bonus Template 2: Daily Market Rate Card */
        <div
          style={{
            flex: 1,
            background:
              "radial-gradient(circle at 85% 15%, rgba(234,88,12,0.22) 0%, rgba(6,95,70,0.22) 38%, #000000 78%)",
            backgroundColor: "#000000",
            padding: aspect === "1080x1350" ? "44px 48px 34px" : "30px 46px 22px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          {/* Market Hero Title */}
          <div style={{ textAlign: "center" }}>
            <div
              style={{
                display: "inline-block",
                backgroundColor: "#065F46",
                color: "#ECFDF5",
                border: "2px solid #10B981",
                borderRadius: "9999px",
                padding: "7px 26px",
                fontSize: "24px",
                fontWeight: 700,
                marginBottom: "14px",
              }}
            >
              দৈনিক পাইকারি বাজারদর আপডেট
            </div>
            <div
              style={{
                fontSize: aspect === "1080x1350" ? "58px" : "50px",
                fontWeight: 700,
                lineHeight: 1.22,
                color: "#FFFFFF",
              }}
            >
              আজকের <span style={{ color: "#F97316" }}>ডিম ও মুরগির</span> বাজারদর
            </div>
            <div
              style={{
                marginTop: "8px",
                fontSize: "25px",
                fontWeight: 500,
                color: "#CBD5E1",
              }}
            >
              {market.marketLocation}
            </div>
          </div>

          {/* Two Structured Price Cards */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: aspect === "1080x1350" ? "26px" : "18px",
            }}
          >
            {/* Egg Section */}
            <div
              style={{
                backgroundColor: "#0F172A",
                border: "2px solid #334155",
                borderRadius: "24px",
                padding: aspect === "1080x1350" ? "28px 34px" : "22px 30px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "16px",
                  borderBottom: "2px solid #1E293B",
                  paddingBottom: "10px",
                }}
              >
                <span style={{ fontSize: "32px", fontWeight: 700, color: "#FDBA74" }}>
                  ডিমের পাইকারি দর
                </span>
                <span
                  style={{
                    fontSize: "22px",
                    fontWeight: 600,
                    color: "#94A3B8",
                    backgroundColor: "#1E293B",
                    padding: "4px 16px",
                    borderRadius: "9999px",
                  }}
                >
                  {market.eggUnit}
                </span>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
                <div
                  style={{
                    backgroundColor: "#1E293B",
                    borderRadius: "18px",
                    padding: "18px 24px",
                    borderLeft: "6px solid #EA580C",
                  }}
                >
                  <div style={{ fontSize: "26px", fontWeight: 600, color: "#E2E8F0" }}>
                    লাল ডিম
                  </div>
                  <div
                    style={{
                      marginTop: "4px",
                      fontSize: "48px",
                      fontWeight: 700,
                      color: "#F97316",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    ৳ {market.redEggPrice}
                  </div>
                </div>

                <div
                  style={{
                    backgroundColor: "#1E293B",
                    borderRadius: "18px",
                    padding: "18px 24px",
                    borderLeft: "6px solid #E2E8F0",
                  }}
                >
                  <div style={{ fontSize: "26px", fontWeight: 600, color: "#E2E8F0" }}>
                    সাদা ডিম
                  </div>
                  <div
                    style={{
                      marginTop: "4px",
                      fontSize: "48px",
                      fontWeight: 700,
                      color: "#FFFFFF",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    ৳ {market.whiteEggPrice}
                  </div>
                </div>
              </div>
            </div>

            {/* Chicken Section */}
            <div
              style={{
                backgroundColor: "#0F172A",
                border: "2px solid #065F46",
                borderRadius: "24px",
                padding: aspect === "1080x1350" ? "28px 34px" : "22px 30px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "16px",
                  borderBottom: "2px solid #1E293B",
                  paddingBottom: "10px",
                }}
              >
                <span style={{ fontSize: "32px", fontWeight: 700, color: "#6EE7B7" }}>
                  মুরগির পাইকারি দর
                </span>
                <span
                  style={{
                    fontSize: "22px",
                    fontWeight: 600,
                    color: "#94A3B8",
                    backgroundColor: "#1E293B",
                    padding: "4px 16px",
                    borderRadius: "9999px",
                  }}
                >
                  {market.chickenUnit}
                </span>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr 1fr",
                  gap: "16px",
                }}
              >
                <div
                  style={{
                    backgroundColor: "#1E293B",
                    borderRadius: "18px",
                    padding: "18px 20px",
                    borderTop: "5px solid #F97316",
                  }}
                >
                  <div style={{ fontSize: "25px", fontWeight: 600, color: "#CBD5E1" }}>
                    ব্রয়লার
                  </div>
                  <div
                    style={{
                      marginTop: "6px",
                      fontSize: "38px",
                      fontWeight: 700,
                      color: "#FFFFFF",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    ৳ {market.broilerPrice}
                  </div>
                </div>

                <div
                  style={{
                    backgroundColor: "#1E293B",
                    borderRadius: "18px",
                    padding: "18px 20px",
                    borderTop: "5px solid #10B981",
                  }}
                >
                  <div style={{ fontSize: "25px", fontWeight: 600, color: "#CBD5E1" }}>
                    সোনালী
                  </div>
                  <div
                    style={{
                      marginTop: "6px",
                      fontSize: "38px",
                      fontWeight: 700,
                      color: "#F97316",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    ৳ {market.sonaliPrice}
                  </div>
                </div>

                <div
                  style={{
                    backgroundColor: "#1E293B",
                    borderRadius: "18px",
                    padding: "18px 20px",
                    borderTop: "5px solid #FBBF24",
                  }}
                >
                  <div style={{ fontSize: "25px", fontWeight: 600, color: "#CBD5E1" }}>
                    কক / ককরেল
                  </div>
                  <div
                    style={{
                      marginTop: "6px",
                      fontSize: "38px",
                      fontWeight: 700,
                      color: "#FFFFFF",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    ৳ {market.cockPrice}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Optional market note */}
          {market.note.trim() && (
            <div
              style={{
                textAlign: "center",
                fontSize: "23px",
                fontWeight: 500,
                color: "#CBD5E1",
                backgroundColor: "rgba(15, 23, 42, 0.85)",
                border: "1px solid #1E293B",
                borderRadius: "14px",
                padding: "12px 24px",
                lineHeight: 1.4,
              }}
            >
              {market.note}
            </div>
          )}
        </div>
      )}

      {/* 3. Branded Angled Geometric Footer Bar */}
      <div
        style={{
          position: "relative",
          height: `${footerHeight}px`,
          width: "100%",
          backgroundColor: "#000000",
          flexShrink: 0,
          overflow: "hidden",
        }}
      >
        {/* Pure SVG geometric angled orange strip + slightly raised left brand block */}
        <svg
          width="1080"
          height={footerHeight}
          viewBox={`0 0 1080 ${footerHeight}`}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          style={{ position: "absolute", inset: 0, display: "block" }}
          aria-hidden="true"
        >
          {/* Main Orange Angled Strip */}
          <polygon points="0,20 1080,20 1080,104 0,104" fill="#EA580C" />
          {/* Subtle top highlight accent line */}
          <polygon points="0,20 1080,20 1080,25 0,25" fill="#FB923C" />
          {/* Slightly raised angled dark-emerald brand tab on left */}
          <polygon points="0,2 405,2 442,104 0,104" fill="#064E3B" />
          {/* Crisp diagonal orange separator edge */}
          <polygon points="402,2 411,2 448,104 439,104" fill="#F97316" />
          {/* Top orange accent on raised tab */}
          <polygon points="0,2 405,2 407,8 0,8" fill="#F97316" />
        </svg>

        {/* Left Raised Brand Content */}
        <div
          style={{
            position: "relative",
            zIndex: 10,
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            paddingLeft: "30px",
            paddingRight: "32px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "14px",
              width: "390px",
              paddingTop: "4px",
            }}
          >
            <AkhiLogo size={54} variant="light" />
            <div
              style={{
                fontSize: "30px",
                fontWeight: 700,
                color: "#FFFFFF",
                lineHeight: 1.15,
                letterSpacing: "-0.01em",
              }}
            >
              {brand.brandName}
            </div>
          </div>

          {/* Right 3 Horizontal Trust Badges */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "flex-end",
              gap: "22px",
              paddingTop: "18px",
              flex: 1,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <div
                style={{
                  width: "34px",
                  height: "34px",
                  borderRadius: "9999px",
                  backgroundColor: "rgba(255,255,255,0.2)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <ShieldCheck size={20} color="#FFFFFF" strokeWidth={2.5} />
              </div>
              <span style={{ fontSize: "23px", fontWeight: 700, color: "#FFFFFF" }}>
                {brand.badge1Text}
              </span>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <div
                style={{
                  width: "34px",
                  height: "34px",
                  borderRadius: "9999px",
                  backgroundColor: "rgba(255,255,255,0.2)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <TrendingUp size={20} color="#FFFFFF" strokeWidth={2.5} />
              </div>
              <span style={{ fontSize: "23px", fontWeight: 700, color: "#FFFFFF" }}>
                {brand.badge2Text}
              </span>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <div
                style={{
                  width: "34px",
                  height: "34px",
                  borderRadius: "9999px",
                  backgroundColor: "rgba(255,255,255,0.2)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Award size={20} color="#FFFFFF" strokeWidth={2.5} />
              </div>
              <span style={{ fontSize: "23px", fontWeight: 700, color: "#FFFFFF" }}>
                {brand.badge3Text}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
