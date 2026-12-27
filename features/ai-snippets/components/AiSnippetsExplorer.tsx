"use client";

import { trackEvent } from "@/lib/events";
import { SearchIcon, XIcon } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import {
  filterAiSnippets,
  getSnippetFilterOptions,
  type SnippetSearchRecord,
} from "../lib/search";
import AiSnippetCard from "./AiSnippetCard";

interface AiSnippetsExplorerProps {
  snippets: SnippetSearchRecord[];
}

export default function AiSnippetsExplorer({
  snippets,
}: AiSnippetsExplorerProps) {
  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<string | null>(null);
  const lastTrackedQuery = useRef("");
  const lastFilter = useRef<string | null>(null);

  const filters = useMemo(() => getSnippetFilterOptions(snippets), [snippets]);
  const results = useMemo(
    () => filterAiSnippets(snippets, { query, filter: activeFilter }),
    [snippets, query, activeFilter],
  );

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2 || trimmed === lastTrackedQuery.current) return;
    const timer = window.setTimeout(() => {
      lastTrackedQuery.current = trimmed;
      trackEvent({
        name: "ai_snippets_search",
        properties: {
          query: trimmed,
          result_count: filterAiSnippets(snippets, {
            query: trimmed,
            filter: activeFilter,
          }).length,
        },
      });
    }, 400);
    return () => window.clearTimeout(timer);
  }, [query, activeFilter, snippets]);

  const selectFilter = (value: string | null) => {
    setActiveFilter(value);
    if (value && value !== lastFilter.current) {
      lastFilter.current = value;
      trackEvent({
        name: "ai_snippets_filter",
        properties: { filter: value },
      });
    }
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <label htmlFor="ai-snippet-search" className="sr-only">
            Search AI Snippets
          </label>
          <SearchIcon
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            id="ai-snippet-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search title, language, framework, or topic"
            className="h-10 w-full rounded-lg border border-border bg-background pl-9 pr-9 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute right-2 top-1/2 inline-flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="Clear search"
            >
              <XIcon className="size-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
        <p
          className="text-sm text-muted-foreground sm:min-w-32 sm:text-right"
          role="status"
          aria-live="polite"
        >
          {results.length} of {snippets.length} snippets
        </p>
      </div>

      <div
        className="mt-4 flex flex-wrap gap-2"
        role="group"
        aria-label="Filter snippets by technology"
      >
        <button
          type="button"
          aria-pressed={activeFilter === null}
          onClick={() => selectFilter(null)}
          className="rounded-full border border-border px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground aria-pressed:border-primary/40 aria-pressed:bg-primary/10 aria-pressed:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          All
        </button>
        {filters.map((filter) => (
          <button
            key={filter.value}
            type="button"
            aria-pressed={activeFilter === filter.value}
            onClick={() => selectFilter(filter.value)}
            className="rounded-full border border-border px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground aria-pressed:border-primary/40 aria-pressed:bg-primary/10 aria-pressed:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {filter.label}
          </button>
        ))}
      </div>

      {results.length > 0 ? (
        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
          {results.map((snippet) => (
            <AiSnippetCard key={snippet.slug} snippet={snippet} />
          ))}
        </div>
      ) : (
        <div className="mt-8 rounded-xl border border-dashed border-border p-8 text-center">
          <p className="text-sm text-muted-foreground">
            No snippets match that search. Try a language, framework, or topic.
          </p>
        </div>
      )}
    </div>
  );
}
