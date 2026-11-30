"use client";

import React from "react";
import { ShieldCheck, TrendingUp, Award } from "lucide-react";
import { AkhiLogo } from "@/components/AkhiLogo";
import { normalizeExternalImageUrl } from "@/lib/image-url";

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

export type MarketPriceDisplayMode = "both" | "wholesale" | "retail";

export interface PhotocardMarketData {
  priceMode: MarketPriceDisplayMode;
  dateLabelBn: string;
  marketLocation: string;
  redEggPrice: string;
  redEggRetailPrice: string;
  whiteEggPrice: string;
  whiteEggRetailPrice: string;
  eggUnit: string;
  broilerPrice: string;
  broilerRetailPrice: string;
  sonaliPrice: string;
  sonaliRetailPrice: string;
  cockPrice: string;
  cockRetailPrice: string;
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
  onImageLoad?: () => void;
  onImageError?: () => void;
}

function resolveCanvasImageUrl(rawUrl: string): string {
  const normalized = normalizeExternalImageUrl(rawUrl);
  if (!normalized) return "/images/seed/broiler-farm-bd.jpg";
  if (
    normalized.startsWith("/") ||
    normalized.startsWith("data:") ||
    normalized.startsWith("blob:")
  ) {
    return normalized;
  }
  if (/^https?:\/\//i.test(normalized)) {
    if (
      typeof window !== "undefined" &&
      normalized.startsWith(window.location.origin)
    ) {
      return normalized;
    }
    return `/api/image-proxy?url=${encodeURIComponent(normalized)}`;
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
  onImageLoad,
  onImageError,
}: PhotocardCanvasProps) {
  const width = 1080;
  const height = aspect === "1080x1350" ? 1350 : 1080;
  const headerHeight = 76;
  const footerHeight = 108;
  const photoHeight = aspect === "1080x1350" ? 760 : 566;

  const dragStartRef = React.useRef<{ x: number; y: number } | null>(null);
  const [failedSrc, setFailedSrc] = React.useState<string | null>(null);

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
  const hasLoadError = failedSrc === displayImageSrc;

  return (
    <div
      ref={cardRef}
      style={{
        width: `${width}px`,
        height: `${height}px`,
        fontFamily:
          "var(--font-noto-serif-bengali), 'SolaimanLipi', 'Kalpurush', 'Noto Serif Bengali', serif",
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
              onLoad={() => {
                if (failedSrc) setFailedSrc(null);
                onImageLoad?.();
              }}
              onError={() => {
                setFailedSrc(displayImageSrc);
                onImageError?.();
              }}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                objectPosition: "50% 50%",
                transform: `translate(${news.panX}%, ${news.panY}%) scale(${news.zoom})`,
                transformOrigin: "center center",
                display: hasLoadError ? "none" : "block",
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
        /* Bonus Template 2: Daily Market Rate Card (Wholesale + Retail) */
        <div
          style={{
            flex: 1,
            background:
              "radial-gradient(circle at 85% 15%, rgba(234,88,12,0.22) 0%, rgba(6,95,70,0.24) 38%, #020617 82%)",
            backgroundColor: "#020617",
            padding: aspect === "1080x1350" ? "38px 46px 30px" : "22px 44px 18px",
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
                padding: "5px 24px",
                fontSize: "22px",
                fontWeight: 700,
                marginBottom: aspect === "1080x1350" ? "12px" : "8px",
              }}
            >
              {market.priceMode === "wholesale"
                ? "দৈনিক পাইকারি বাজারদর"
                : market.priceMode === "retail"
                  ? "দৈনিক খুচরা বাজারদর"
                  : "দৈনিক পাইকারি ও খুচরা বাজারদর"}
            </div>
            <div
              style={{
                fontSize: aspect === "1080x1350" ? "54px" : "44px",
                fontWeight: 700,
                lineHeight: 1.2,
                color: "#FFFFFF",
              }}
            >
              আজকের <span style={{ color: "#F97316" }}>ডিম ও মুরগির</span> বাজারদর
            </div>
            <div
              style={{
                marginTop: "6px",
                fontSize: "23px",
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
              gap: aspect === "1080x1350" ? "24px" : "14px",
            }}
          >
            {/* Egg Section */}
            <div
              style={{
                backgroundColor: "#0F172A",
                border: "2px solid #334155",
                borderRadius: "22px",
                padding: aspect === "1080x1350" ? "24px 32px" : "16px 26px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: aspect === "1080x1350" ? "16px" : "12px",
                  borderBottom: "2px solid #1E293B",
                  paddingBottom: "8px",
                }}
              >
                <span style={{ fontSize: "28px", fontWeight: 700, color: "#FDBA74" }}>
                  {market.priceMode === "wholesale"
                    ? "ডিমের পাইকারি দর"
                    : market.priceMode === "retail"
                      ? "ডিমের খুচরা দর"
                      : "ডিমের পাইকারি ও খুচরা দর"}
                </span>
                <span
                  style={{
                    fontSize: "20px",
                    fontWeight: 600,
                    color: "#CBD5E1",
                    backgroundColor: "#1E293B",
                    padding: "4px 16px",
                    borderRadius: "9999px",
                  }}
                >
                  {market.eggUnit}
                </span>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "18px" }}>
                {[
                  {
                    label: "লাল ডিম",
                    wholesale: market.redEggPrice,
                    retail: market.redEggRetailPrice,
                    border: "#EA580C",
                    wholesaleColor: "#F97316",
                  },
                  {
                    label: "সাদা ডিম",
                    wholesale: market.whiteEggPrice,
                    retail: market.whiteEggRetailPrice,
                    border: "#E2E8F0",
                    wholesaleColor: "#FFFFFF",
                  },
                ].map((egg) => (
                  <div
                    key={egg.label}
                    style={{
                      backgroundColor: "#1E293B",
                      borderRadius: "16px",
                      padding: aspect === "1080x1350" ? "18px 22px" : "13px 18px",
                      borderLeft: `6px solid ${egg.border}`,
                    }}
                  >
                    <div
                      style={{
                        fontSize: "24px",
                        fontWeight: 700,
                        color: "#F1F5F9",
                        marginBottom: "8px",
                      }}
                    >
                      {egg.label}
                    </div>
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns:
                          market.priceMode === "both" ? "1fr 1fr" : "1fr",
                        gap: "12px",
                        alignItems: "end",
                      }}
                    >
                      {market.priceMode !== "retail" && (
                        <div>
                          {market.priceMode === "both" && (
                            <div
                              style={{
                                fontSize: "18px",
                                fontWeight: 600,
                                color: "#94A3B8",
                              }}
                            >
                              পাইকারি
                            </div>
                          )}
                          <div
                            style={{
                              fontSize:
                                market.priceMode === "both"
                                  ? aspect === "1080x1350"
                                    ? "38px"
                                    : "34px"
                                  : "46px",
                              fontWeight: 700,
                              color: egg.wholesaleColor,
                              lineHeight: 1.15,
                              fontVariantNumeric: "tabular-nums",
                            }}
                          >
                            ৳ {egg.wholesale}
                          </div>
                        </div>
                      )}
                      {market.priceMode !== "wholesale" && (
                        <div
                          style={
                            market.priceMode === "both"
                              ? {
                                  borderLeft: "1px solid rgba(255,255,255,0.14)",
                                  paddingLeft: "12px",
                                }
                              : undefined
                          }
                        >
                          {market.priceMode === "both" && (
                            <div
                              style={{
                                fontSize: "18px",
                                fontWeight: 600,
                                color: "#6EE7B7",
                              }}
                            >
                              খুচরা
                            </div>
                          )}
                          <div
                            style={{
                              fontSize:
                                market.priceMode === "both"
                                  ? aspect === "1080x1350"
                                    ? "36px"
                                    : "32px"
                                  : "46px",
                              fontWeight: 700,
                              color: "#ECFDF5",
                              lineHeight: 1.15,
                              fontVariantNumeric: "tabular-nums",
                            }}
                          >
                            ৳ {egg.retail}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Chicken Section */}
            <div
              style={{
                backgroundColor: "#0F172A",
                border: "2px solid #065F46",
                borderRadius: "22px",
                padding: aspect === "1080x1350" ? "24px 32px" : "16px 26px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: aspect === "1080x1350" ? "16px" : "12px",
                  borderBottom: "2px solid #1E293B",
                  paddingBottom: "8px",
                }}
              >
                <span style={{ fontSize: "28px", fontWeight: 700, color: "#6EE7B7" }}>
                  {market.priceMode === "wholesale"
                    ? "মুরগির পাইকারি দর"
                    : market.priceMode === "retail"
                      ? "মুরগির খুচরা দর"
                      : "মুরগির পাইকারি ও খুচরা দর"}
                </span>
                <span
                  style={{
                    fontSize: "20px",
                    fontWeight: 600,
                    color: "#CBD5E1",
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
                  gap: "14px",
                }}
              >
                {[
                  {
                    label: "ব্রয়লার",
                    wholesale: market.broilerPrice,
                    retail: market.broilerRetailPrice,
                    accent: "#F97316",
                    wholesaleColor: "#FFFFFF",
                  },
                  {
                    label: "সোনালী",
                    wholesale: market.sonaliPrice,
                    retail: market.sonaliRetailPrice,
                    accent: "#10B981",
                    wholesaleColor: "#F97316",
                  },
                  {
                    label: "কক / ককরেল",
                    wholesale: market.cockPrice,
                    retail: market.cockRetailPrice,
                    accent: "#FBBF24",
                    wholesaleColor: "#FFFFFF",
                  },
                ].map((bird) => (
                  <div
                    key={bird.label}
                    style={{
                      backgroundColor: "#1E293B",
                      borderRadius: "16px",
                      padding: aspect === "1080x1350" ? "18px 18px" : "13px 16px",
                      borderTop: `5px solid ${bird.accent}`,
                    }}
                  >
                    <div
                      style={{
                        fontSize: "23px",
                        fontWeight: 700,
                        color: "#F1F5F9",
                        marginBottom: "8px",
                      }}
                    >
                      {bird.label}
                    </div>
                    {market.priceMode !== "retail" && (
                      <div>
                        {market.priceMode === "both" && (
                          <div style={{ fontSize: "17px", fontWeight: 600, color: "#94A3B8" }}>
                            পাইকারি
                          </div>
                        )}
                        <div
                          style={{
                            fontSize:
                              market.priceMode === "both"
                                ? aspect === "1080x1350"
                                  ? "33px"
                                  : "29px"
                                : "38px",
                            fontWeight: 700,
                            color: bird.wholesaleColor,
                            lineHeight: 1.2,
                            fontVariantNumeric: "tabular-nums",
                          }}
                        >
                          ৳ {bird.wholesale}
                        </div>
                      </div>
                    )}
                    {market.priceMode !== "wholesale" && (
                      <div
                        style={
                          market.priceMode === "both"
                            ? {
                                marginTop: "8px",
                                paddingTop: "8px",
                                borderTop: "1px solid rgba(255,255,255,0.12)",
                              }
                            : undefined
                        }
                      >
                        {market.priceMode === "both" && (
                          <div style={{ fontSize: "17px", fontWeight: 600, color: "#6EE7B7" }}>
                            খুচরা
                          </div>
                        )}
                        <div
                          style={{
                            fontSize:
                              market.priceMode === "both"
                                ? aspect === "1080x1350"
                                  ? "30px"
                                  : "26px"
                                : "38px",
                            fontWeight: 700,
                            color: "#ECFDF5",
                            lineHeight: 1.2,
                            fontVariantNumeric: "tabular-nums",
                          }}
                        >
                          ৳ {bird.retail}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Optional market note */}
          {market.note.trim() && (
            <div
              style={{
                textAlign: "center",
                fontSize: "21px",
                fontWeight: 500,
                color: "#CBD5E1",
                backgroundColor: "rgba(15, 23, 42, 0.88)",
                border: "1px solid #1E293B",
                borderRadius: "14px",
                padding: "10px 22px",
                lineHeight: 1.35,
              }}
            >
              {market.note}
            </div>
          )}
        </div>
      )}

      {/* 3. Professional Broadcast-Style Editorial Footer */}
      <div
        style={{
          position: "relative",
          height: `${footerHeight}px`,
          width: "100%",
          background:
            "linear-gradient(95deg, #0D2918 0%, #163C24 40%, #0F172A 100%)",
          borderTop: "4px solid #D7774A",
          flexShrink: 0,
          overflow: "hidden",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          paddingLeft: "34px",
          paddingRight: "34px",
          boxSizing: "border-box",
        }}
      >
        {/* Subtle top highlight sheen */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: "1px",
            background:
              "linear-gradient(90deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0.06) 100%)",
            pointerEvents: "none",
          }}
        />

        {/* Left Brand Lockup */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "15px",
            flexShrink: 0,
          }}
        >
          <AkhiLogo size={60} variant="light" plainImg />
          <div>
            <div
              style={{
                fontSize: "29px",
                fontWeight: 700,
                color: "#FFFFFF",
                lineHeight: 1.15,
                letterSpacing: "-0.01em",
              }}
            >
              {brand.brandName}
            </div>
            <div
              style={{
                marginTop: "3px",
                fontSize: "15px",
                fontWeight: 600,
                color: "#FDBA74",
                letterSpacing: "0.02em",
              }}
            >
              AKHI POULTRY FARM • সংবাদ ও খামার সেবা
            </div>
          </div>
        </div>

        {/* Hairline Editorial Divider */}
        <div
          style={{
            width: "1px",
            height: "64px",
            backgroundColor: "rgba(255, 255, 255, 0.16)",
            marginLeft: "24px",
            marginRight: "24px",
            flexShrink: 0,
          }}
        />

        {/* Right Trust Pills + Verified Contact Strip */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-end",
            justifyContent: "center",
            gap: "8px",
            flex: 1,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "flex-end",
              gap: "10px",
              flexWrap: "nowrap",
            }}
          >
            {[
              { text: brand.badge1Text, Icon: ShieldCheck, color: "#34D399" },
              { text: brand.badge2Text, Icon: TrendingUp, color: "#FB923C" },
              { text: brand.badge3Text, Icon: Award, color: "#FBBF24" },
            ].map(({ text, Icon, color }) => (
              <div
                key={text}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "7px",
                  backgroundColor: "rgba(255, 255, 255, 0.08)",
                  border: "1px solid rgba(255, 255, 255, 0.16)",
                  borderRadius: "9999px",
                  padding: "6px 14px",
                  whiteSpace: "nowrap",
                }}
              >
                <Icon size={17} color={color} strokeWidth={2.5} />
                <span
                  style={{
                    fontSize: "18px",
                    fontWeight: 700,
                    color: "#F8FAFC",
                    lineHeight: 1.1,
                  }}
                >
                  {text}
                </span>
              </div>
            ))}
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "14px",
              fontSize: "15px",
              fontWeight: 600,
              color: "#CBD5E1",
              letterSpacing: "0.01em",
            }}
          >
            <span>fb.com/akhipoultryfarm</span>
            <span style={{ color: "#D7774A" }}>•</span>
            <span>হটলাইন / হোয়াটসঅ্যাপ: +8801733919156</span>
          </div>
        </div>
      </div>
    </div>
  );
}
