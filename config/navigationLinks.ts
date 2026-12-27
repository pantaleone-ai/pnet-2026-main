import { truncateDescription } from "@/lib/seo";
import type { NavigationLinkType } from "@/types";
import {
  // UserIcon as AboutMeIcon,
  RssIcon as BlogIcon,
  // GraduationCapIcon as EducationIcon,
  // FileTextIcon as ExperienceIcon,
  LayoutGridIcon as AppsIcon,
  // MailIcon as ContactIcon,
  ShoppingCartIcon as ShopIcon,
  BrainIcon,
  WorkflowIcon,
  StoreIcon,
  BriefcaseIcon,
  FileTextIcon,
  CalendarIcon,
  BotIcon as ChatbotIcon,
  Code2Icon,
} from "lucide-react";

const NAVIGATION_LINKS: NavigationLinkType[] = [
  // {
  //   icon: AboutMeIcon,
  //   href: "/about",
  //   label: "About",
  //   subNavigationLinks: [
  //     {
  //       href: "/about",
  //       label: "About Me",
  //       description: truncateDescription("Background and skills", 30),
  //       icon: AboutMeIcon,
  //     },
  //     {
  //       href: "/experience",
  //       label: "Experience",
  //       description: truncateDescription("Background and Experience", 30),
  //       icon: ExperienceIcon,
  //     },
  //     {
  //       href: "/education",
  //       label: "Education",
  //       description: truncateDescription("Education and certifications", 30),
  //       icon: EducationIcon,
  //     },
  //   ],
  // },
  {
    icon: BriefcaseIcon,
    href: "/services",
    label: "Services",
    subNavigationLinks: [
      {
        href: "/services",
        label: "Services",
        description: truncateDescription("Services and pricing", 30),
        icon: BriefcaseIcon,
      },
      {
        href: "/b2b",
        label: "B2B Solutions",
        description: truncateDescription("AI work for teams", 30),
        icon: BriefcaseIcon,
      },
      {
        href: "/resources/ai-readiness-guide",
        label: "AI Readiness Guide",
        description: truncateDescription("Checklist and worksheet", 30),
        icon: FileTextIcon,
      },
      {
        href: "/custom-business-chatbot",
        label: "Business Chatbot",
        description: truncateDescription("Self-service AI assistant", 30),
        icon: ChatbotIcon,
      },
      {
        href: "/contact?book=true",
        label: "Discuss a workflow",
        description: truncateDescription("Discuss a workflow", 30),
        icon: CalendarIcon,
      },
    ],
  },
  {
    icon: WorkflowIcon,
    href: "/ai-blueprints",
    label: "AI Blueprints",
  },
  {
    icon: ShopIcon,
    href: "/shop",
    label: "Shop",
    subNavigationLinks: [
      {
        href: "/shop/ai-apps",
        label: "AI Apps",
        description: truncateDescription("AI Apps", 30),
        icon: BrainIcon,
      },
      {
        href: "/shop/ai-workflows",
        label: "AI & N8N Workflows",
        description: truncateDescription("AI & N8N Workflows", 30),
        icon: WorkflowIcon,
      },
      {
        href: "/shop/",
        label: "View All Products",
        description: truncateDescription("Everything for sale", 30),
        icon: StoreIcon,
      },
    ],
  },
  {
    icon: AppsIcon,
    href: "/apps",
    label: "Apps",
  },
  {
    icon: Code2Icon,
    href: "/ai-snippets",
    label: "AI Snippets",
    subNavigationLinks: [
      {
        href: "/ai-snippets",
        label: "AI Snippets",
        description: truncateDescription("Code examples and patterns", 30),
        icon: Code2Icon,
      },
      {
        href: "/ai-snippets/topics/cloudflare",
        label: "Cloudflare",
        description: truncateDescription("Workers, D1, KV, and R2", 30),
        icon: Code2Icon,
      },
      {
        href: "/ai-snippets/topics/ai-engineering",
        label: "AI Engineering",
        description: truncateDescription("Agent and RAG patterns", 30),
        icon: Code2Icon,
      },
      {
        href: "/ai-snippets/topics/nextjs",
        label: "Next.js",
        description: truncateDescription("App Router patterns", 30),
        icon: Code2Icon,
      },
      {
        href: "/ai-snippets/topics/automation",
        label: "Automation",
        description: truncateDescription("Webhooks and workflows", 30),
        icon: Code2Icon,
      },
    ],
  },
  {
    icon: BlogIcon,
    href: "/blog",
    label: "Blog",
    subNavigationLinks: [
      {
        href: "/blog",
        label: "Blog",
        description: truncateDescription("Long-form technical articles", 30),
        icon: BlogIcon,
      },
      {
        href: "/ai-snippets",
        label: "AI Snippets",
        description: truncateDescription("Code examples and patterns", 30),
        icon: Code2Icon,
      },
    ],
  },
  // {
  //   icon: ContactIcon,
  //   href: "/contact",
  //   label: "Contact",
  // },
];

export default NAVIGATION_LINKS;
