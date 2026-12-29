export const PLATFORM_IDS = [
  "instagram",
  "facebook",
  "pinterest",
  "x",
  "linkedin",
] as const;

export type NativePlatform = (typeof PLATFORM_IDS)[number];
export type SourceType = "blog" | "snippet";
export type CardTemplate = "quote" | "code" | "statement";

export interface LayoutSpec {
  width: number;
  height: number;
  padding: number;
  logoSize: number;
  brandSize: number;
  titleSize: number;
  quoteBase: number;
  quoteMin: number;
  statementBase: number;
  statementMin: number;
  codeBase: number;
  codeMin: number;
  codeLineHeight: number;
  codeMaxLineChars: number;
  showLineNumbers: boolean;
}

/**
 * One renderer, per-platform geometry. Text is reflowed by the shared layout
 * helpers; images are never stretched or cropped.
 */
export const PLATFORM_SPECS: Record<NativePlatform, LayoutSpec> = {
  instagram: {
    width: 1080,
    height: 1350,
    padding: 76,
    logoSize: 48,
    brandSize: 30,
    titleSize: 28,
    quoteBase: 66,
    quoteMin: 44,
    statementBase: 68,
    statementMin: 44,
    codeBase: 28,
    codeMin: 20,
    codeLineHeight: 1.5,
    codeMaxLineChars: 46,
    showLineNumbers: true,
  },
  facebook: {
    width: 1200,
    height: 630,
    padding: 60,
    logoSize: 40,
    brandSize: 24,
    titleSize: 22,
    quoteBase: 52,
    quoteMin: 34,
    statementBase: 54,
    statementMin: 34,
    codeBase: 24,
    codeMin: 17,
    codeLineHeight: 1.45,
    codeMaxLineChars: 66,
    showLineNumbers: false,
  },
  pinterest: {
    width: 1000,
    height: 1500,
    padding: 72,
    logoSize: 48,
    brandSize: 28,
    titleSize: 26,
    quoteBase: 62,
    quoteMin: 42,
    statementBase: 64,
    statementMin: 42,
    codeBase: 26,
    codeMin: 19,
    codeLineHeight: 1.5,
    codeMaxLineChars: 42,
    showLineNumbers: true,
  },
  x: {
    width: 1200,
    height: 675,
    padding: 60,
    logoSize: 40,
    brandSize: 24,
    titleSize: 22,
    quoteBase: 54,
    quoteMin: 34,
    statementBase: 56,
    statementMin: 34,
    codeBase: 24,
    codeMin: 17,
    codeLineHeight: 1.45,
    codeMaxLineChars: 66,
    showLineNumbers: false,
  },
  linkedin: {
    width: 1200,
    height: 627,
    padding: 60,
    logoSize: 40,
    brandSize: 24,
    titleSize: 22,
    quoteBase: 52,
    quoteMin: 34,
    statementBase: 54,
    statementMin: 34,
    codeBase: 24,
    codeMin: 17,
    codeLineHeight: 1.45,
    codeMaxLineChars: 66,
    showLineNumbers: false,
  },
};

export const SITE_URL = "https://www.pantaleone.net";
export const BRAND_NAME = "Pantaleone.net";
export const BRAND_HANDLE = "@m_pantaleone";
export const CARD_PUBLIC_ROOT = "public/social-cards";
export const CARD_METADATA_ROOT = "config/social-cards";
export const RENDERER_VERSION = "1";

export function publicPathToUrl(publicPath: string): string {
  return `${SITE_URL}/${publicPath.replace(/^public\//, "")}`;
}

export function socialCardPath(
  sourceType: SourceType,
  slug: string,
  cardKey: string,
  platform: NativePlatform,
  template: CardTemplate,
  index: number,
): string {
  return `${CARD_PUBLIC_ROOT}/${sourceType}/${slug}/${cardKey}/${platform}/${template}-${index}.png`;
}
