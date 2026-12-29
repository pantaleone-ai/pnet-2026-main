// source.config.ts
import { z as z2 } from "zod";
import {
  defineCollections,
  defineDocs,
  defineConfig,
  frontmatterSchema as frontmatterSchema2
} from "fumadocs-mdx/config";
import lastModified from "fumadocs-mdx/plugins/last-modified";

// config/schemas/base-schemas.ts
import { z } from "zod";
import { frontmatterSchema } from "fumadocs-mdx/config";
var baseProjectSchema = frontmatterSchema.extend({
  title: z.string(),
  description: z.string(),
  category: z.string(),
  fromDate: z.string(),
  toDate: z.string(),
  imageUrl: z.string().optional(),
  imageAlt: z.string().optional(),
  featured: z.boolean(),
  showOnPortfolio: z.boolean().default(true),
  websiteUrl: z.string().optional(),
  githubUrl: z.string().optional(),
  videoEmbedUrl: z.string().optional(),
  videoEmbedAlt: z.string().optional(),
  techStacks: z.array(z.string()).optional(),
  weight: z.number().optional()
});
var blogPostSchema = frontmatterSchema.extend({
  title: z.string(),
  description: z.string(),
  created: z.string(),
  lastUpdated: z.string().optional(),
  image: z.string(),
  imageAlt: z.string().optional(),
  author: z.string().optional(),
  authorAvatar: z.string().optional(),
  authorAvatarAlt: z.string().optional(),
  category: z.string().optional(),
  tags: z.array(z.string()).optional(),
  seo: z.array(z.string()).optional(),
  pillar: z.string().optional(),
  cluster: z.string().optional(),
  intent: z.string().optional(),
  status: z.string().optional(),
  /** Editorial social cards are opt-in; see docs/SOCIAL_CARDS.md. */
  socialCards: z.boolean().optional(),
  relatedSnippets: z.array(z.string()).optional()
});
var dateOnlySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");
var aiSnippetSchema = frontmatterSchema.extend({
  title: z.string().min(1),
  description: z.string().min(1),
  date: dateOnlySchema,
  updatedAt: dateOnlySchema.optional(),
  status: z.enum(["published", "draft"]).default("published"),
  socialCards: z.boolean().optional(),
  author: z.string().min(1).default("Matt Pantaleone"),
  language: z.string().min(1),
  frameworks: z.array(z.string()).optional(),
  topics: z.array(z.string().min(1)).min(1),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]).default("intermediate"),
  featured: z.boolean().default(false),
  related: z.object({
    blog: z.array(z.string()).optional(),
    snippets: z.array(z.string()).optional(),
    blueprints: z.array(z.string()).optional()
  }).optional(),
  source: z.object({
    url: z.string().url().optional(),
    label: z.string().optional()
  }).optional(),
  testedVersions: z.array(z.string()).optional(),
  keywords: z.array(z.string()).optional(),
  seo: z.array(z.string()).optional(),
  image: z.string().optional(),
  imageAlt: z.string().optional()
});
var privacySchema = frontmatterSchema.extend({
  title: z.string(),
  description: z.string().optional(),
  lastModified: z.union([z.string(), z.number(), z.date()]).optional()
});
var changelogSchema = frontmatterSchema.extend({
  title: z.string(),
  description: z.string(),
  created: z.string()
});
var blueprintSchema = frontmatterSchema.extend({
  title: z.string(),
  description: z.string(),
  created: z.string(),
  lastUpdated: z.string().optional(),
  image: z.string(),
  imageAlt: z.string().optional(),
  author: z.string().optional(),
  blueprintType: z.enum([
    "ai-agent",
    "automation-workflow",
    "agentic-workflow"
  ]),
  category: z.string(),
  tags: z.array(z.string()).optional(),
  techStacks: z.array(z.string()).optional(),
  integrations: z.array(z.string()).optional(),
  hasCodePackage: z.boolean().default(false),
  codeUrl: z.string().optional(),
  workflowFile: z.string().optional(),
  difficulty: z.string().optional(),
  seo: z.array(z.string()).optional(),
  status: z.string().optional(),
  relatedBlog: z.array(z.string()).optional(),
  relatedSnippets: z.array(z.string()).optional()
});
var shopProductSchema = frontmatterSchema.extend({
  title: z.string(),
  description: z.string(),
  category: z.string(),
  price: z.number(),
  currency: z.string().default("USD"),
  sku: z.string().optional(),
  mpn: z.string().optional(),
  gtin: z.string().optional(),
  inventory: z.number().default(9999),
  availability: z.string().default("in_stock"),
  condition: z.string().default("new"),
  brand: z.string().default("Pantaleone Digital Services"),
  googleProductCategory: z.string().optional(),
  productType: z.string().optional(),
  identifierExists: z.boolean().default(false),
  purchaseUrl: z.string().optional(),
  imageUrl: z.string().optional(),
  imageAlt: z.string().optional(),
  additionalImages: z.array(
    z.object({
      url: z.string(),
      alt: z.string().optional()
    })
  ).optional(),
  featured: z.boolean().default(false),
  isDigital: z.boolean().default(true),
  fromDate: z.string().optional(),
  toDate: z.string().optional(),
  websiteUrl: z.string().optional(),
  githubUrl: z.string().optional(),
  videoEmbedUrl: z.string().optional(),
  videoEmbedAlt: z.string().optional(),
  techStacks: z.array(z.string()).optional(),
  weight: z.number().optional(),
  itemCondition: z.enum(["NewCondition", "UsedCondition", "RefurbishedCondition"]).optional(),
  priceValidUntil: z.string().optional(),
  brandLogo: z.string().optional(),
  timeToValue: z.number().optional(),
  targetKeywords: z.array(z.string()).optional(),
  documentationUrl: z.string().optional(),
  architectureDiagram: z.string().optional(),
  coreStack: z.array(z.string()).optional(),
  primaryLibraries: z.array(z.string()).optional(),
  infrastructureRequirements: z.array(z.string()).optional()
});

// source.config.ts
var featuredApps = defineDocs({
  dir: "features/home/content/featured-apps",
  docs: defineCollections({
    type: "doc",
    dir: "features/home/content/featured-apps",
    schema: baseProjectSchema.extend({
      imageUrl: baseProjectSchema.shape.imageUrl.unwrap(),
      imageAlt: baseProjectSchema.shape.imageAlt.unwrap()
    })
  })
});
var webApps = defineDocs({
  dir: "features/about/content/web-apps",
  docs: defineCollections({
    type: "doc",
    dir: "features/about/content/web-apps",
    schema: baseProjectSchema.extend({
      imageUrl: baseProjectSchema.shape.imageUrl.unwrap(),
      imageAlt: baseProjectSchema.shape.imageAlt.unwrap()
    })
  })
});
var projects = defineDocs({
  dir: "features/projects/content",
  docs: defineCollections({
    type: "doc",
    dir: "features/projects/content",
    schema: baseProjectSchema
  })
});
var education = defineDocs({
  dir: "features/education/content",
  docs: defineCollections({
    type: "doc",
    dir: "features/education/content",
    schema: frontmatterSchema2.extend({
      title: z2.string(),
      description: z2.string().optional(),
      institution: z2.string().optional(),
      degree: z2.string().optional(),
      fromDate: z2.string().optional(),
      toDate: z2.string().optional(),
      location: z2.string().optional(),
      websiteUrl: z2.string().optional(),
      imageUrl: z2.string().optional(),
      imageAlt: z2.string().optional()
    })
  })
});
var blog = defineDocs({
  dir: "features/blog/content",
  docs: defineCollections({
    type: "doc",
    dir: "features/blog/content",
    schema: blogPostSchema
  })
});
var blueprints = defineDocs({
  dir: "features/blueprints/content",
  docs: defineCollections({
    type: "doc",
    dir: "features/blueprints/content",
    schema: blueprintSchema
  })
});
var aiSnippets = defineDocs({
  dir: "features/ai-snippets/content",
  docs: defineCollections({
    type: "doc",
    dir: "features/ai-snippets/content",
    schema: aiSnippetSchema
  })
});
var privacy = defineDocs({
  dir: "features/privacy/content",
  docs: defineCollections({
    type: "doc",
    dir: "features/privacy/content",
    schema: privacySchema
  })
});
var changelog = defineDocs({
  dir: "features/changelog/content",
  docs: defineCollections({
    type: "doc",
    dir: "features/changelog/content",
    schema: changelogSchema
  })
});
var shopProductSchema2 = frontmatterSchema2.extend({
  title: z2.string(),
  description: z2.string(),
  category: z2.string(),
  price: z2.number(),
  currency: z2.string().default("USD"),
  sku: z2.string().optional(),
  inventory: z2.number().optional(),
  purchaseUrl: z2.string().optional(),
  stripeProductId: z2.string().optional(),
  stripePriceId: z2.string().optional(),
  stripePaymentLink: z2.string().optional(),
  imageUrl: z2.string().optional(),
  imageAlt: z2.string().optional(),
  additionalImages: z2.array(
    z2.object({
      url: z2.string(),
      alt: z2.string().optional()
    })
  ).optional(),
  featured: z2.boolean().default(false),
  isDigital: z2.boolean().default(true),
  fromDate: z2.string().default(""),
  toDate: z2.string().default(""),
  websiteUrl: z2.string().optional(),
  githubUrl: z2.string().optional(),
  videoEmbedUrl: z2.string().optional(),
  videoEmbedAlt: z2.string().optional(),
  techStacks: z2.array(z2.string()).optional(),
  weight: z2.number().optional(),
  timeToValue: z2.number().optional(),
  targetKeywords: z2.array(z2.string()).optional(),
  documentationUrl: z2.string().optional(),
  architectureDiagram: z2.string().optional(),
  coreStack: z2.array(z2.string()).optional(),
  primaryLibraries: z2.array(z2.string()).optional(),
  infrastructureRequirements: z2.array(z2.string()).optional()
});
var shop = defineDocs({
  dir: "features/shop/content",
  docs: defineCollections({
    type: "doc",
    dir: "features/shop/content",
    schema: shopProductSchema2
  })
});
var source_config_default = defineConfig({
  mdxOptions: {
    remarkImageOptions: {
      // Remote cover/body images (img.pantaleone.net) are fetched at build
      // time to obtain dimensions. A transient fetch failure must not fail
      // the whole production deploy (Vercel dpl_HRZUuufvxs5gjUC2xkuHhMf3qH7L,
      // agent-dna4.webp AggregateError). "ignore" leaves the image as-is.
      onError: "ignore"
    }
  },
  plugins: [lastModified()]
});
export {
  aiSnippets,
  blog,
  blueprints,
  changelog,
  source_config_default as default,
  education,
  featuredApps,
  privacy,
  projects,
  shop,
  webApps
};
