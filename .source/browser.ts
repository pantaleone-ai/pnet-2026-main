// @ts-nocheck
import { browser } from 'fumadocs-mdx/runtime/browser';
import type * as Config from '../source.config';

const create = browser<typeof Config, import("fumadocs-mdx/runtime/types").InternalTypeConfig & {
  DocData: {
  }
} & {
  DocData: {
    aiSnippets: {
      /**
       * Last modified date of document file, obtained from version control.
       *
       */
      lastModified?: Date;
    },
    blog: {
      /**
       * Last modified date of document file, obtained from version control.
       *
       */
      lastModified?: Date;
    },
    blueprints: {
      /**
       * Last modified date of document file, obtained from version control.
       *
       */
      lastModified?: Date;
    },
    changelog: {
      /**
       * Last modified date of document file, obtained from version control.
       *
       */
      lastModified?: Date;
    },
    education: {
      /**
       * Last modified date of document file, obtained from version control.
       *
       */
      lastModified?: Date;
    },
    featuredApps: {
      /**
       * Last modified date of document file, obtained from version control.
       *
       */
      lastModified?: Date;
    },
    privacy: {
      /**
       * Last modified date of document file, obtained from version control.
       *
       */
      lastModified?: Date;
    },
    projects: {
      /**
       * Last modified date of document file, obtained from version control.
       *
       */
      lastModified?: Date;
    },
    shop: {
      /**
       * Last modified date of document file, obtained from version control.
       *
       */
      lastModified?: Date;
    },
    webApps: {
      /**
       * Last modified date of document file, obtained from version control.
       *
       */
      lastModified?: Date;
    },
  }
}>();
const browserCollections = {
  aiSnippets: create.doc("aiSnippets", {"ai-agent-tool-loop.mdx": () => import("../features/ai-snippets/content/ai-agent-tool-loop.mdx?collection=aiSnippets"), "cloudflare-d1-upsert.mdx": () => import("../features/ai-snippets/content/cloudflare-d1-upsert.mdx?collection=aiSnippets"), "cloudflare-workers-cache-headers.mdx": () => import("../features/ai-snippets/content/cloudflare-workers-cache-headers.mdx?collection=aiSnippets"), "d1-batch-insert.mdx": () => import("../features/ai-snippets/content/d1-batch-insert.mdx?collection=aiSnippets"), "json-wrangler-cpu-limit.mdx": () => import("../features/ai-snippets/content/json-wrangler-cpu-limit.mdx?collection=aiSnippets"), "n8n-webhook-verify.mdx": () => import("../features/ai-snippets/content/n8n-webhook-verify.mdx?collection=aiSnippets"), "nextjs-static-route-metadata.mdx": () => import("../features/ai-snippets/content/nextjs-static-route-metadata.mdx?collection=aiSnippets"), "r2-backup-sync.mdx": () => import("../features/ai-snippets/content/r2-backup-sync.mdx?collection=aiSnippets"), "rag-chunk-text.mdx": () => import("../features/ai-snippets/content/rag-chunk-text.mdx?collection=aiSnippets"), "sql-d1-monthly-rollup.mdx": () => import("../features/ai-snippets/content/sql-d1-monthly-rollup.mdx?collection=aiSnippets"), }),
  blog: create.doc("blog", {"100k-ai-prompts-claude-gpt-gemini-expert-system.mdx": () => import("../features/blog/content/100k-ai-prompts-claude-gpt-gemini-expert-system.mdx?collection=blog"), "activate-top-oauth-providers-inapp.mdx": () => import("../features/blog/content/activate-top-oauth-providers-inapp.mdx?collection=blog"), "agentdna-enterprise-ai-agent-infrastructure.mdx": () => import("../features/blog/content/agentdna-enterprise-ai-agent-infrastructure.mdx?collection=blog"), "agentic-ai-economy-openrouter-state-of-ai-2026.mdx": () => import("../features/blog/content/agentic-ai-economy-openrouter-state-of-ai-2026.mdx?collection=blog"), "ai-agent-workflows.mdx": () => import("../features/blog/content/ai-agent-workflows.mdx?collection=blog"), "ai-chatbot-vs-live-chat.mdx": () => import("../features/blog/content/ai-chatbot-vs-live-chat.mdx?collection=blog"), "ai-companies.mdx": () => import("../features/blog/content/ai-companies.mdx?collection=blog"), "ai-readiness-assessment-checklist.mdx": () => import("../features/blog/content/ai-readiness-assessment-checklist.mdx?collection=blog"), "aisystem-prompts-hidden-blueprint.mdx": () => import("../features/blog/content/aisystem-prompts-hidden-blueprint.mdx?collection=blog"), "always-on-ai-agents-architecture-memory-operations.mdx": () => import("../features/blog/content/always-on-ai-agents-architecture-memory-operations.mdx?collection=blog"), "best-open-source-ways-to-create-synthetic-audiences.mdx": () => import("../features/blog/content/best-open-source-ways-to-create-synthetic-audiences.mdx?collection=blog"), "best-practices-for-local-redis-use-with-local-N8N.mdx": () => import("../features/blog/content/best-practices-for-local-redis-use-with-local-N8N.mdx?collection=blog"), "building-ai-agent-workflows-n8n-langchain.mdx": () => import("../features/blog/content/building-ai-agent-workflows-n8n-langchain.mdx?collection=blog"), "building-an-agentic-ableton-live-production-system.mdx": () => import("../features/blog/content/building-an-agentic-ableton-live-production-system.mdx?collection=blog"), "claude-code-leak-agent-architecture.mdx": () => import("../features/blog/content/claude-code-leak-agent-architecture.mdx?collection=blog"), "claude-opus-4-7-system-prompt-analysis.mdx": () => import("../features/blog/content/claude-opus-4-7-system-prompt-analysis.mdx?collection=blog"), "claude-opus-4.5-system-prompt-analysis-prompt-tips-tricks.mdx": () => import("../features/blog/content/claude-opus-4.5-system-prompt-analysis-prompt-tips-tricks.mdx?collection=blog"), "claude-opus-4.6-system-prompt-analysis-tuning-insights-template.mdx": () => import("../features/blog/content/claude-opus-4.6-system-prompt-analysis-tuning-insights-template.mdx?collection=blog"), "claude-opus-5-5-system-prompt-analysis-prompting-guide.mdx": () => import("../features/blog/content/claude-opus-5-5-system-prompt-analysis-prompting-guide.mdx?collection=blog"), "claude-sonnet-4-5-system-prompt-analysis.mdx": () => import("../features/blog/content/claude-sonnet-4-5-system-prompt-analysis.mdx?collection=blog"), "claude-sonnet4-5-improve-quality.mdx": () => import("../features/blog/content/claude-sonnet4-5-improve-quality.mdx?collection=blog"), "cloudflare-waf-workers-security-guide.mdx": () => import("../features/blog/content/cloudflare-waf-workers-security-guide.mdx?collection=blog"), "code-prompt-bytes.mdx": () => import("../features/blog/content/code-prompt-bytes.mdx?collection=blog"), "content-engine-setup-coding-agents.mdx": () => import("../features/blog/content/content-engine-setup-coding-agents.mdx?collection=blog"), "creative-coding.mdx": () => import("../features/blog/content/creative-coding.mdx?collection=blog"), "free-authentication-nextjs-ai-agent-saas-app-quickstart.mdx": () => import("../features/blog/content/free-authentication-nextjs-ai-agent-saas-app-quickstart.mdx?collection=blog"), "gpt5-system-prompt-leak.mdx": () => import("../features/blog/content/gpt5-system-prompt-leak.mdx?collection=blog"), "grok-4-systep-prompt-analysis-tips-prompting-tricks.mdx": () => import("../features/blog/content/grok-4-systep-prompt-analysis-tips-prompting-tricks.mdx?collection=blog"), "how-to-reduce-cloudflare-workers-cpu-time.mdx": () => import("../features/blog/content/how-to-reduce-cloudflare-workers-cpu-time.mdx?collection=blog"), "introducing-business-chatbot.mdx": () => import("../features/blog/content/introducing-business-chatbot.mdx?collection=blog"), "leaders-are-builders-time-to-lead.mdx": () => import("../features/blog/content/leaders-are-builders-time-to-lead.mdx?collection=blog"), "llms-txt-for-ai-agent-discovery-and-optimization.mdx": () => import("../features/blog/content/llms-txt-for-ai-agent-discovery-and-optimization.mdx?collection=blog"), "mcp-ai-server-for-highquality-ai.mdx": () => import("../features/blog/content/mcp-ai-server-for-highquality-ai.mdx?collection=blog"), "measuring-ai-agent-roi.mdx": () => import("../features/blog/content/measuring-ai-agent-roi.mdx?collection=blog"), "migrating-vercel-postgresql-to-cloudflare-practical-guide.mdx": () => import("../features/blog/content/migrating-vercel-postgresql-to-cloudflare-practical-guide.mdx?collection=blog"), "modern-saas-boilerplate-easy-setup-instructions.mdx": () => import("../features/blog/content/modern-saas-boilerplate-easy-setup-instructions.mdx?collection=blog"), "nano-banana-3-image-generation-editing-guide.mdx": () => import("../features/blog/content/nano-banana-3-image-generation-editing-guide.mdx?collection=blog"), "nano-banana-pro-prompt-collection.mdx": () => import("../features/blog/content/nano-banana-pro-prompt-collection.mdx?collection=blog"), "pantaleone-business-chatbot-architecture.mdx": () => import("../features/blog/content/pantaleone-business-chatbot-architecture.mdx?collection=blog"), "private-ai-stack-setup-in-minutes.mdx": () => import("../features/blog/content/private-ai-stack-setup-in-minutes.mdx?collection=blog"), "v0-system-ai-prompt-analysis.mdx": () => import("../features/blog/content/v0-system-ai-prompt-analysis.mdx?collection=blog"), "veo3-prompt-playbook-json-prompts-for-brand-alignment.mdx": () => import("../features/blog/content/veo3-prompt-playbook-json-prompts-for-brand-alignment.mdx?collection=blog"), }),
  blueprints: create.doc("blueprints", {"comfyui-image-generation-pipeline.mdx": () => import("../features/blueprints/content/comfyui-image-generation-pipeline.mdx?collection=blueprints"), "content-pipeline.mdx": () => import("../features/blueprints/content/content-pipeline.mdx?collection=blueprints"), "meeting-transcript-analyzer.mdx": () => import("../features/blueprints/content/meeting-transcript-analyzer.mdx?collection=blueprints"), "mixphd-inbound-triage.mdx": () => import("../features/blueprints/content/mixphd-inbound-triage.mdx?collection=blueprints"), }),
  changelog: create.doc("changelog", {"changelog.mdx": () => import("../features/changelog/content/changelog.mdx?collection=changelog"), }),
  education: create.doc("education", {"education.mdx": () => import("../features/education/content/education.mdx?collection=education"), }),
  featuredApps: create.doc("featuredApps", {"nextjs-saas-starter.mdx": () => import("../features/home/content/featured-apps/nextjs-saas-starter.mdx?collection=featuredApps"), "profitsignals-ai-agent.mdx": () => import("../features/home/content/featured-apps/profitsignals-ai-agent.mdx?collection=featuredApps"), "qr-code-generator.mdx": () => import("../features/home/content/featured-apps/qr-code-generator.mdx?collection=featuredApps"), }),
  privacy: create.doc("privacy", {"privacy.mdx": () => import("../features/privacy/content/privacy.mdx?collection=privacy"), "terms.mdx": () => import("../features/privacy/content/terms.mdx?collection=privacy"), }),
  projects: create.doc("projects", {"agentdna-enterprise-ai-agent-stack.mdx": () => import("../features/projects/content/agentdna-enterprise-ai-agent-stack.mdx?collection=projects"), "ai-saas-starter-nextjs-betterauth-supabase-free-boilerplate.mdx": () => import("../features/projects/content/ai-saas-starter-nextjs-betterauth-supabase-free-boilerplate.mdx?collection=projects"), "aicapturelab-virtual-product-photography.mdx": () => import("../features/projects/content/aicapturelab-virtual-product-photography.mdx?collection=projects"), "aiceo-ai-employees.mdx": () => import("../features/projects/content/aiceo-ai-employees.mdx?collection=projects"), "imgsquash.mdx": () => import("../features/projects/content/imgsquash.mdx?collection=projects"), "migratecms-migrate-anycms-to-nextjs.mdx": () => import("../features/projects/content/migratecms-migrate-anycms-to-nextjs.mdx?collection=projects"), "mixphd.mdx": () => import("../features/projects/content/mixphd.mdx?collection=projects"), "pantaleonenet.mdx": () => import("../features/projects/content/pantaleonenet.mdx?collection=projects"), "profitsignals-ai-chat-agent.mdx": () => import("../features/projects/content/profitsignals-ai-chat-agent.mdx?collection=projects"), "proswing-baseball-swing-analysis.mdx": () => import("../features/projects/content/proswing-baseball-swing-analysis.mdx?collection=projects"), "qrcode-generator-free-nextjs15-tailwind.mdx": () => import("../features/projects/content/qrcode-generator-free-nextjs15-tailwind.mdx?collection=projects"), "skillsnap-increase-ai-skills.mdx": () => import("../features/projects/content/skillsnap-increase-ai-skills.mdx?collection=projects"), }),
  shop: create.doc("shop", {"ai-apps/custom-ai-artwork-commerce-gallery-app.mdx": () => import("../features/shop/content/ai-apps/custom-ai-artwork-commerce-gallery-app.mdx?collection=shop"), "ai-apps/imgsquash-tool.mdx": () => import("../features/shop/content/ai-apps/imgsquash-tool.mdx?collection=shop"), "ai-apps/migratecms-tool.mdx": () => import("../features/shop/content/ai-apps/migratecms-tool.mdx?collection=shop"), "ai-apps/mixphd-app.mdx": () => import("../features/shop/content/ai-apps/mixphd-app.mdx?collection=shop"), "ai-apps/nextjs-ai-starter-app.mdx": () => import("../features/shop/content/ai-apps/nextjs-ai-starter-app.mdx?collection=shop"), "ai-apps/profitsignals-app.mdx": () => import("../features/shop/content/ai-apps/profitsignals-app.mdx?collection=shop"), "ai-apps/qr-generator-tool.mdx": () => import("../features/shop/content/ai-apps/qr-generator-tool.mdx?collection=shop"), "ai-apps/skillsnap-guide.mdx": () => import("../features/shop/content/ai-apps/skillsnap-guide.mdx?collection=shop"), "ai-apps/vision-deck-custom-ppt-platform-mdx.mdx": () => import("../features/shop/content/ai-apps/vision-deck-custom-ppt-platform-mdx.mdx?collection=shop"), "ai-workflows/100k-ai-prompts-pack.mdx": () => import("../features/shop/content/ai-workflows/100k-ai-prompts-pack.mdx?collection=shop"), "ai-workflows/5000-n8n-workflows-automation-bundle.mdx": () => import("../features/shop/content/ai-workflows/5000-n8n-workflows-automation-bundle.mdx?collection=shop"), "ai-workflows/free-n8n-workflow-starter-pack.mdx": () => import("../features/shop/content/ai-workflows/free-n8n-workflow-starter-pack.mdx?collection=shop"), "ai-workflows/leaked-system-prompt-pack-claude-v0.mdx": () => import("../features/shop/content/ai-workflows/leaked-system-prompt-pack-claude-v0.mdx?collection=shop"), "ai-workflows/nano-banana-pro-10000-prompts.mdx": () => import("../features/shop/content/ai-workflows/nano-banana-pro-10000-prompts.mdx?collection=shop"), }),
  webApps: create.doc("webApps", {"full-stack-blog-app.mdx": () => import("../features/about/content/web-apps/full-stack-blog-app.mdx?collection=webApps"), "portfolio-website-v1.mdx": () => import("../features/about/content/web-apps/portfolio-website-v1.mdx?collection=webApps"), "portfolio-website-v2.mdx": () => import("../features/about/content/web-apps/portfolio-website-v2.mdx?collection=webApps"), "portfolio-website-v3.mdx": () => import("../features/about/content/web-apps/portfolio-website-v3.mdx?collection=webApps"), }),
};
export default browserCollections;