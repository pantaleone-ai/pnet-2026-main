import Heading from "@/components/HeadingTitle";
import SeparatorHorizontal from "@/components/SeparatorHorizontal";
import HEAD from "@/config/seo/head";
import { siteConfig } from "@/config/site";
import { ENGAGEMENTS, SERVICES_FAQS } from "@/features/services/data";
import CapabilitiesSection from "@/features/services/components/CapabilitiesSection";
import DeliverySection from "@/features/services/components/DeliverySection";
import EngagementSection from "@/features/services/components/EngagementSection";
import FaqSection from "@/features/services/components/FaqSection";
import ServicesFinalCta from "@/features/services/components/ServicesFinalCta";
import ServicesIntro from "@/features/services/components/ServicesIntro";
import StandardsSection from "@/features/services/components/StandardsSection";
import WorkSection from "@/features/services/components/WorkSection";
import { ENTITY } from "@/lib/seo/ai-discovery";
import { getPageMetadata } from "@/lib/seo/page-metadata";
import type { HeadType } from "@/types";
import type { Metadata } from "next";

export const dynamic = "force-static";

const PAGE = "Services";
const page = HEAD.find((p: HeadType) => p.page === PAGE) as HeadType;

// HEAD is the single source of truth; title renders absolute so the root
// template never double-appends the brand.
export const metadata: Metadata = getPageMetadata(page, "/services.md");

function getServicesJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: "AI engineering and automation services",
    description: page.description,
    serviceType: "AI engineering",
    url: `${siteConfig.url}/services`,
    provider: {
      "@type": "Organization",
      "@id": ENTITY.org.id,
      name: ENTITY.org.name,
      url: siteConfig.url,
    },
    areaServed: ENTITY.org.areaServed,
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "AI engineering engagements",
      itemListElement: ENGAGEMENTS.map((engagement) => ({
        "@type": "Offer",
        name: engagement.name,
        description: engagement.description,
        url: `${siteConfig.url}${engagement.cta.href}`,
        // Only fixed-price engagements publish a numeric price. The custom
        // engagement intentionally carries no price field.
        ...(engagement.priceAmount !== undefined
          ? { price: engagement.priceAmount, priceCurrency: "USD" }
          : {}),
      })),
    },
  };
}

function getFaqJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: SERVICES_FAQS.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}

function getBreadcrumbJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: siteConfig.url,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Services",
        item: `${siteConfig.url}/services`,
      },
    ],
  };
}

export default function ServicesPage() {
  return (
    <>
      <SeparatorHorizontal borderTop={false} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(getServicesJsonLd()),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(getFaqJsonLd()),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(getBreadcrumbJsonLd()),
        }}
      />
      <link rel="alternate" type="text/markdown" href="/services.md" />
      <link rel="describedby" href="/llms.txt" />
      <main className="mx-auto flex flex-col">
        <Heading
          title="AI systems. Engineered for real work."
          textStyleClassName="text-3xl font-semibold md:text-5xl"
          gridId="grid-services"
          as="h1"
        />
        <SeparatorHorizontal short={true} />
        <ServicesIntro />
        <CapabilitiesSection />
        <WorkSection />
        <DeliverySection />
        <EngagementSection />
        <StandardsSection />
        <FaqSection />
        <ServicesFinalCta />
      </main>
      <SeparatorHorizontal short={true} />
      <SeparatorHorizontal borderBottom={false} />
    </>
  );
}
