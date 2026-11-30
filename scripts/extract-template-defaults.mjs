import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const templatesDir = path.join(__dirname, '../src/components/templates');

// Tailwind font size mapping
const TAILWIND_SIZES = {
  'text-xs': '12px',
  'text-sm': '14px',
  'text-base': '16px',
  'text-lg': '18px',
  'text-xl': '20px',
  'text-2xl': '24px',
  'text-3xl': '30px',
  'text-4xl': '36px',
  'text-5xl': '48px',
  'text-6xl': '60px',
  'text-7xl': '72px',
};

// Tailwind font family mapping
const TAILWIND_FONTS = {
  'font-headline': 'Poppins',
  'font-body': 'PT Sans',
  'font-serif': 'Playfair Display',
  'font-sans': 'Inter',
  'font-mono': 'Share Tech Mono',
};

// Font weight mapping
const TAILWIND_WEIGHTS = {
  'font-thin': '100',
  'font-extralight': '200',
  'font-light': '300',
  'font-normal': '400',
  'font-medium': '500',
  'font-semibold': '600',
  'font-bold': '700',
  'font-extrabold': '800',
  'font-black': '900',
};

export function parseClasses(className, inlineStyle, fallbackFont = 'Inter', fallbackSize = '20px') {
  let font = fallbackFont;
  let size = fallbackSize;
  let weight = '400';

  if (inlineStyle) {
    const fontMatch = inlineStyle.match(/fontFamily:\s*['"`]([^'"`]+)['"`]/i);
    if (fontMatch) {
      font = fontMatch[1].split(',')[0].replace(/['"`]/g, '').trim();
    }
  }

  if (className) {
    const classes = className.split(/\s+/);
    for (const c of classes) {
      if (TAILWIND_SIZES[c]) {
        size = TAILWIND_SIZES[c];
      }
      if (TAILWIND_FONTS[c]) {
        font = TAILWIND_FONTS[c];
      }
      if (TAILWIND_WEIGHTS[c]) {
        weight = TAILWIND_WEIGHTS[c];
      }
    }
  }

  return { font, size, weight };
}

export function extractAllTemplates() {
  const templates = {};

  for (let i = 1; i <= 50; i++) {
    const templateId = `template${i}`;
    const filePath = path.join(templatesDir, `Template${i}.tsx`);
    if (!fs.existsSync(filePath)) continue;

    const content = fs.readFileSync(filePath, 'utf8');

    // Extract title element
    // Look for tags containing {name}
    let titleClasses = '';
    let titleInlineStyle = '';
    let titleTag = 'h1';

    // Regex to match JSX tag containing {name}
    const titleRegex = /<([a-zA-Z0-9]+)([^>]*?)>[\s\S]*?\{name\}[\s\S]*?<\/\1>/;
    const titleMatch = content.match(titleRegex);

    if (titleMatch) {
      titleTag = titleMatch[1];
      const attrs = titleMatch[2];
      const classMatch = attrs.match(/className=(?:\{`([^`]+)`\}|"([^"]+)"|'([^']+)')/);
      if (classMatch) {
        titleClasses = classMatch[1] || classMatch[2] || classMatch[3] || '';
      }
      const styleMatch = attrs.match(/style=\{([^}]+)\}/);
      if (styleMatch) {
        titleInlineStyle = styleMatch[1];
      }
    }

    // Extract subtitle element
    let subtitleClasses = '';
    let subtitleInlineStyle = '';
    let subtitleTag = 'p';

    const subRegex = /<([a-zA-Z0-9]+)([^>]*?)>[\s\S]*?\{(?:line|currentSubtitle)\}[\s\S]*?<\/\1>/;
    const subMatch = content.match(subRegex);

    if (subMatch) {
      subtitleTag = subMatch[1];
      const attrs = subMatch[2];
      const classMatch = attrs.match(/className=(?:\{`([^`]+)`\}|"([^"]+)"|'([^']+)')/);
      if (classMatch) {
        subtitleClasses = classMatch[1] || classMatch[2] || classMatch[3] || '';
      }
      const styleMatch = attrs.match(/style=\{([^}]+)\}/);
      if (styleMatch) {
        subtitleInlineStyle = styleMatch[1];
      }
    }

    // Check for container-level font styles in the file (e.g. font-mono, Share Tech Mono, Great Vibes, Crimson Text, etc.)
    let containerFont = null;
    const containerFontMatch = content.match(/fontFamily:\s*['"`]([^'"`]+)['"`]/i);
    if (containerFontMatch) {
      containerFont = containerFontMatch[1].split(',')[0].replace(/['"`]/g, '').trim();
    } else if (content.includes('font-serif')) {
      containerFont = 'Playfair Display';
    } else if (content.includes('font-headline')) {
      containerFont = 'Poppins';
    } else if (content.includes('font-mono')) {
      containerFont = 'Share Tech Mono';
    }

    const titleParsed = parseClasses(titleClasses, titleInlineStyle, containerFont || 'Poppins', '24px');
    const subtitleParsed = parseClasses(subtitleClasses, subtitleInlineStyle, containerFont || 'Inter', '18px');

    templates[templateId] = {
      id: templateId,
      name: `Template ${i}`,
      titleFont: titleParsed.font,
      titleSize: titleParsed.size,
      titleWeight: titleParsed.weight,
      titleClasses: titleClasses.trim(),
      subtitleFont: subtitleParsed.font,
      subtitleSize: subtitleParsed.size,
      subtitleWeight: subtitleParsed.weight,
      subtitleClasses: subtitleClasses.trim(),
      updatedAt: Date.now()
    };
  }

  return templates;
}

const all = extractAllTemplates();
fs.writeFileSync(path.join(__dirname, '../src/data/templateDefaults.json'), JSON.stringify(all, null, 2));
console.log(`Extracted default properties for ${Object.keys(all).length} templates.`);

