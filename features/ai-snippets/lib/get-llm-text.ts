import { renderLLMText } from "@/features/blog/lib/get-llm-text";

import type { AiSnippetType } from "../types/AiSnippetType";

export async function getAiSnippetLLMText(snippet: AiSnippetType) {
  return renderLLMText({
    title: snippet.title,
    description: snippet.description,
    content: snippet.content,
    updatedAt: snippet.updatedAt ?? snippet.date,
  });
}
