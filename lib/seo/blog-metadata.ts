import type { BlogPostFrontmatter } from "@/features/blog/types/BlogPostFrontmatter";

type BlogKeywordInput = Pick<
  BlogPostFrontmatter,
  "title" | "seo" | "tags" | "category"
>;

export function getBlogKeywords(data: BlogKeywordInput): string {
  const seo = data.seo?.filter(Boolean) ?? [];
  if (seo.length > 0) return [...new Set(seo)].join(", ");
  const tags = data.tags?.filter(Boolean) ?? [];
  if (tags.length > 0) return [...new Set(tags)].join(", ");
  return data.title;
}
