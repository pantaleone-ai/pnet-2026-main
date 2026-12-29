import type { ChannelCopy } from "./copy";
import type {
  CardTemplate,
  NativePlatform,
  SourceType,
} from "./platforms";
import type { CardSource, SelectedCode, SelectedQuote } from "./source";

export interface CardImageRecord {
  template: CardTemplate;
  index: number;
  publicPath: string;
  url: string;
  width: number;
  height: number;
}

export interface PlatformCardSet {
  width: number;
  height: number;
  images: CardImageRecord[];
  copy: ChannelCopy;
}

export interface ShareReadyChannel {
  text: string;
  canonicalUrl: string;
  imageUrl: string;
  segments?: number;
}

export interface SocialCardMetadata {
  schemaVersion: 1;
  sourceType: SourceType;
  source: {
    slug: string;
    title: string;
    description: string;
    canonicalUrl: string;
    sourceVersion: string;
    filePath: string;
  };
  cardKey: string;
  rendererVersion: string;
  generatedAt: string;
  selection: {
    quotes: SelectedQuote[];
    code?: SelectedCode;
    statement: string;
  };
  platforms: Partial<Record<NativePlatform, PlatformCardSet>>;
  shareReady: {
    sms: ShareReadyChannel;
    imessage: ShareReadyChannel;
  };
  generation: {
    status: "generated";
    skipped: Array<{ platform: NativePlatform; reason: string }>;
  };
}

export interface GeneratedCardResult {
  metadata: SocialCardMetadata;
  metadataPath: string;
  filesWritten: string[];
}

export function isEditorialMetadata(value: unknown): value is SocialCardMetadata {
  if (!value || typeof value !== "object") return false;
  const v = value as Partial<SocialCardMetadata>;
  return (
    v.schemaVersion === 1 &&
    typeof v.cardKey === "string" &&
    typeof v.source?.slug === "string" &&
    typeof v.platforms === "object"
  );
}

export type { CardSource };
