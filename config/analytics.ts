/**
 * Analytics Configuration
 * Centralized configuration for all analytics services
 */

export const analyticsConfig = {
  // Google Analytics configuration
  googleAnalytics: {
    enabled: !!process.env.NEXT_PUBLIC_GOOGLE_ANALYTICS_ID,
    id: process.env.NEXT_PUBLIC_GOOGLE_ANALYTICS_ID || "",
  },

  // Meta Pixel configuration
  metaPixel: {
    enabled: !!process.env.NEXT_PUBLIC_META_PIXEL_ID,
    id: process.env.NEXT_PUBLIC_META_PIXEL_ID || "",
  },
};

export type AnalyticsConfig = typeof analyticsConfig;
