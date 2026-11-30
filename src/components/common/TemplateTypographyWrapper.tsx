"use client";

import React, { useEffect, useRef, useMemo } from "react";
import { getGoogleFontHref } from "@/lib/fontCatalog";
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
  const subtitleFont = data.fontConfig?.subtitleFont || data.subtitleFont;
  const subtitleSize = data.fontConfig?.subtitleSize || data.subtitleSize;

  const hasCustomTypography = useMemo(() => {
    return Boolean(
      (titleFont && titleFont !== "default") ||
      (subtitleFont && subtitleFont !== "default") ||
      titleSize ||
      subtitleSize
    );
  }, [titleFont, titleSize, subtitleFont, subtitleSize]);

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

  // Dynamic DOM tagger + MutationObserver for templates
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

      // 2. Tag Subtitle elements (ignoring buttons, branding, and prompt notices)
      const ignoreTexts = ["Click anywhere to play", "Saywith", "Playing from your library", name];
      const candidates = container.querySelectorAll("main p, main span, [class*='sub'] p, [class*='sub'] span, [data-saywith-subtitle='true']");
      candidates.forEach((node) => {
        if (node.children.length === 0 && node.textContent) {
          const text = node.textContent.trim();
          if (
            text &&
            !ignoreTexts.includes(text) &&
            !node.classList.contains("saywith-title-target") &&
            !node.closest("button")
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

  const cssVariables: Record<string, string> = {};
  if (titleFont && titleFont !== "default") {
    cssVariables["--saywith-title-font"] = `'${titleFont}', sans-serif`;
  }
  if (titleSize) {
    cssVariables["--saywith-title-size"] = titleSize;
  }
  if (subtitleFont && subtitleFont !== "default") {
    cssVariables["--saywith-sub-font"] = `'${subtitleFont}', sans-serif`;
  }
  if (subtitleSize) {
    cssVariables["--saywith-sub-size"] = subtitleSize;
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
          ${titleFont && titleFont !== "default" ? `font-family: var(--saywith-title-font) !important;` : ""}
          ${titleSize ? `font-size: var(--saywith-title-size) !important;` : ""}
        }
        .saywith-customized-typography .saywith-sub-target,
        .saywith-customized-typography [data-saywith-subtitle="true"] {
          ${subtitleFont && subtitleFont !== "default" ? `font-family: var(--saywith-sub-font) !important;` : ""}
          ${subtitleSize ? `font-size: var(--saywith-sub-size) !important;` : ""}
        }
      `}</style>
      {children}
    </div>
  );
}
