export interface FontOption {
  value: string;
  label: string;
  category: "Serif" | "Sans-Serif" | "Cursive / Script" | "Display / Bold" | "Vintage / Monospace";
  googleFontFamily: string;
}

export const AVAILABLE_FONTS: FontOption[] = [
  // Serif
  { value: "Playfair Display", label: "Playfair Display", category: "Serif", googleFontFamily: "Playfair+Display:wght@400;600;700" },
  { value: "Cinzel", label: "Cinzel", category: "Serif", googleFontFamily: "Cinzel:wght@400;600;700" },
  { value: "Lora", label: "Lora", category: "Serif", googleFontFamily: "Lora:wght@400;600;700" },
  { value: "Merriweather", label: "Merriweather", category: "Serif", googleFontFamily: "Merriweather:wght@300;400;700" },
  { value: "Crimson Text", label: "Crimson Text", category: "Serif", googleFontFamily: "Crimson+Text:wght@400;600;700" },

  // Cursive & Script
  { value: "Dancing Script", label: "Dancing Script", category: "Cursive / Script", googleFontFamily: "Dancing+Script:wght@400;600;700" },
  { value: "Great Vibes", label: "Great Vibes", category: "Cursive / Script", googleFontFamily: "Great+Vibes" },
  { value: "Caveat", label: "Caveat", category: "Cursive / Script", googleFontFamily: "Caveat:wght@400;600;700" },
  { value: "Pacifico", label: "Pacifico", category: "Cursive / Script", googleFontFamily: "Pacifico" },
  { value: "Sacramento", label: "Sacramento", category: "Cursive / Script", googleFontFamily: "Sacramento" },

  // Sans-Serif
  { value: "Poppins", label: "Poppins", category: "Sans-Serif", googleFontFamily: "Poppins:wght@400;600;700" },
  { value: "Inter", label: "Inter", category: "Sans-Serif", googleFontFamily: "Inter:wght@400;500;700" },
  { value: "PT Sans", label: "PT Sans", category: "Sans-Serif", googleFontFamily: "PT+Sans:wght@400;700" },
  { value: "Montserrat", label: "Montserrat", category: "Sans-Serif", googleFontFamily: "Montserrat:wght@400;600;800" },
  { value: "Space Grotesk", label: "Space Grotesk", category: "Sans-Serif", googleFontFamily: "Space+Grotesk:wght@400;600;700" },
  { value: "Outfit", label: "Outfit", category: "Sans-Serif", googleFontFamily: "Outfit:wght@400;600;700" },

  // Display & Impact
  { value: "Bebas Neue", label: "Bebas Neue", category: "Display / Bold", googleFontFamily: "Bebas+Neue" },
  { value: "Oswald", label: "Oswald", category: "Display / Bold", googleFontFamily: "Oswald:wght@400;600;700" },
  { value: "Anton", label: "Anton", category: "Display / Bold", googleFontFamily: "Anton" },
  { value: "Orbitron", label: "Orbitron", category: "Display / Bold", googleFontFamily: "Orbitron:wght@400;700" },
  { value: "Exo 2", label: "Exo 2", category: "Display / Bold", googleFontFamily: "Exo+2:wght@400;700" },

  // Vintage & Monospace
  { value: "Special Elite", label: "Special Elite", category: "Vintage / Monospace", googleFontFamily: "Special+Elite" },
  { value: "Share Tech Mono", label: "Share Tech Mono", category: "Vintage / Monospace", googleFontFamily: "Share+Tech+Mono" },
  { value: "Space Mono", label: "Space Mono", category: "Vintage / Monospace", googleFontFamily: "Space+Mono:wght@400;700" },
];

export function getGoogleFontHref(fontFamilies: (string | undefined)[]): string | null {
  const familiesToLoad = fontFamilies
    .filter((f): f is string => Boolean(f && f !== "default" && f.trim()))
    .map((f) => {
      const match = AVAILABLE_FONTS.find((opt) => opt.value.toLowerCase() === f.toLowerCase());
      return match ? match.googleFontFamily : f.replace(/\s+/g, "+");
    });

  const unique = Array.from(new Set(familiesToLoad));
  if (unique.length === 0) return null;

  return `https://fonts.googleapis.com/css2?${unique.map((u) => `family=${u}`).join("&")}&display=swap`;
}

export function getFontFallback(fontName: string): string {
  const match = AVAILABLE_FONTS.find((opt) => opt.value.toLowerCase() === fontName.toLowerCase());
  if (!match) return "sans-serif";
  switch (match.category) {
    case "Cursive / Script":
      return "cursive";
    case "Serif":
      return "serif";
    case "Vintage / Monospace":
      return "monospace";
    default:
      return "sans-serif";
  }
}

export function getFontFamilyCss(fontName: string): string {
  const fallback = getFontFallback(fontName);
  return `'${fontName}', ${fallback}`;
}

