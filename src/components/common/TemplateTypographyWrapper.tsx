"use client";

import React, { useEffect, useRef, useMemo } from "react";
import { getGoogleFontHref, getFontFamilyCss } from "@/lib/fontCatalog";
import { type SaywithData } from "@/app/fr/[id]/page";

interface TemplateTypographyWrapperProps {
  data: SaywithData;
  children: React.ReactNode;
}

export function TemplateTypographyWrapper({ data, children }: TemplateTypographyWrapperProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Extract custom font configuration (supports both nested fontConfig and flat properties)
  const titleFont = data.fontConfig?.titleFont || data.titleFont;
  const titleSize = data.fontConfig?.titleSize || data.titleSize;
  const titleColor = data.fontConfig?.titleColor || data.titleColor;
  const subtitleFont = data.fontConfig?.subtitleFont || data.subtitleFont;
  const subtitleSize = data.fontConfig?.subtitleSize || data.subtitleSize;
  const subtitleColor = data.fontConfig?.subtitleColor || data.subtitleColor;

  const hasCustomTypography = useMemo(() => {
    return Boolean(
      (titleFont && titleFont !== "default") ||
      (subtitleFont && subtitleFont !== "default") ||
      titleSize ||
      subtitleSize ||
      (titleColor && titleColor !== "default") ||
      (subtitleColor && subtitleColor !== "default")
    );
  }, [titleFont, titleSize, titleColor, subtitleFont, subtitleSize, subtitleColor]);

  // Dynamically load Google Fonts if needed
  const fontUrl = useMemo(() => {
    if (!hasCustomTypography) return null;
    return getGoogleFontHref([
      titleFont && titleFont !== "default" ? titleFont : undefined,
      subtitleFont && subtitleFont !== "default" ? subtitleFont : undefined,
    ]);
  }, [hasCustomTypography, titleFont, subtitleFont]);

  useEffect(() => {
    if (fontUrl && typeof document !== "undefined") {
      const linkId = "saywith-custom-google-fonts";
      let linkEl = document.getElementById(linkId) as HTMLLinkElement | null;
      if (!linkEl) {
        linkEl = document.createElement("link");
        linkEl.id = linkId;
        linkEl.rel = "stylesheet";
        document.head.appendChild(linkEl);
      }
      linkEl.href = fontUrl;
    }
  }, [fontUrl]);

  // Dynamic DOM tagger + MutationObserver across all templates
  useEffect(() => {
    if (!hasCustomTypography || !containerRef.current) return;

    const container = containerRef.current;
    const name = data.name?.trim();

    const tagElements = () => {
      // 1. Tag Title elements if text matches content name
      if (name) {
        const allNodes = container.querySelectorAll("h1, h2, h3, h4, p, span, div");
        allNodes.forEach((node) => {
          if (node.children.length === 0 && node.textContent?.trim() === name) {
            node.classList.add("saywith-title-target");
          }
        });
      }

      // 2. Tag Subtitle elements across all templates
      const ignoreTexts = [
        "Click anywhere to play",
        "Click to play",
        "Click to Launch",
        "Saywith",
        "Playing from your library",
        name,
      ];

      const candidates = container.querySelectorAll("p, span, [data-saywith-subtitle='true']");
      candidates.forEach((node) => {
        if (node.children.length === 0 && node.textContent) {
          const text = node.textContent.trim();
          if (
            text &&
            !ignoreTexts.includes(text) &&
            !node.classList.contains("saywith-title-target") &&
            !node.closest("button") &&
            !node.closest("header") &&
            !node.closest("nav")
          ) {
            node.classList.add("saywith-sub-target");
          }
        }
      });
    };

    tagElements();

    // Observe changes as subtitles update in real-time during playback
    const observer = new MutationObserver(() => {
      tagElements();
    });

    observer.observe(container, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    return () => {
      observer.disconnect();
    };
  }, [hasCustomTypography, data.name]);

  // If no customization is present (e.g. past records before this update), render 100% native
  if (!hasCustomTypography) {
    return <>{children}</>;
  }

  // Calculate browser scale compensation for font sizes < 12px
  // Browsers (like Chrome/WebKit) have internal minimum font size floors (often 10px-12px).
  // Using transform: scale() allows text to scale smoothly all the way down to 5px without browser clamping.
  const titleSizeNum = titleSize ? parseFloat(titleSize) : null;
  const subtitleSizeNum = subtitleSize ? parseFloat(subtitleSize) : null;

  const titleScale = titleSizeNum && titleSizeNum < 12 ? titleSizeNum / 12 : 1;
  const subtitleScale = subtitleSizeNum && subtitleSizeNum < 12 ? subtitleSizeNum / 12 : 1;

  const effectiveTitleSizeCss = titleSizeNum && titleSizeNum < 12 ? "12px" : titleSize;
  const effectiveSubtitleSizeCss = subtitleSizeNum && subtitleSizeNum < 12 ? "12px" : subtitleSize;

  const cssVariables: Record<string, string> = {};
  if (titleFont && titleFont !== "default") {
    cssVariables["--saywith-title-font"] = getFontFamilyCss(titleFont);
  }
  if (effectiveTitleSizeCss) {
    cssVariables["--saywith-title-size"] = effectiveTitleSizeCss;
  }
  if (titleColor && titleColor !== "default") {
    cssVariables["--saywith-title-color"] = titleColor;
  }
  if (subtitleFont && subtitleFont !== "default") {
    cssVariables["--saywith-sub-font"] = getFontFamilyCss(subtitleFont);
  }
  if (effectiveSubtitleSizeCss) {
    cssVariables["--saywith-sub-size"] = effectiveSubtitleSizeCss;
  }
  if (subtitleColor && subtitleColor !== "default") {
    cssVariables["--saywith-sub-color"] = subtitleColor;
  }

  return (
    <div
      ref={containerRef}
      className="saywith-customized-typography w-full h-full"
      style={cssVariables as React.CSSProperties}
    >
      <style>{`
        .saywith-customized-typography .saywith-title-target,
        .saywith-customized-typography [data-saywith-title="true"] {
          -webkit-text-size-adjust: none !important;
          text-size-adjust: none !important;
          ${titleFont && titleFont !== "default" ? `font-family: var(--saywith-title-font) !important;` : ""}
          ${titleSize ? `font-size: var(--saywith-title-size) !important;` : ""}
          ${titleColor && titleColor !== "default" ? `color: var(--saywith-title-color) !important;` : ""}
          ${titleScale < 1 ? `
            transform: scale(${titleScale}) !important;
            transform-origin: center center !important;
            display: inline-block !important;
          ` : ""}
        }
        .saywith-customized-typography .saywith-sub-target,
        .saywith-customized-typography [data-saywith-subtitle="true"] {
          -webkit-text-size-adjust: none !important;
          text-size-adjust: none !important;
          ${subtitleFont && subtitleFont !== "default" ? `font-family: var(--saywith-sub-font) !important;` : ""}
          ${subtitleSize ? `font-size: var(--saywith-sub-size) !important;` : ""}
          ${subtitleColor && subtitleColor !== "default" ? `color: var(--saywith-sub-color) !important;` : ""}
          ${subtitleScale < 1 ? `
            transform: scale(${subtitleScale}) !important;
            transform-origin: center center !important;
            display: inline-block !important;
          ` : ""}
        }
      `}</style>
      {children}
    </div>
  );
}
