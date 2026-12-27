import LinkWrapper from "@/components/LinkWrapper";
import { formatDate } from "@/lib/helpers";
import { cn } from "@/lib/utils";

import type { SnippetSearchRecord } from "../lib/search";

function titleCase(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

interface AiSnippetCardProps {
  snippet: SnippetSearchRecord;
  className?: string;
}

export default function AiSnippetCard({
  snippet,
  className,
}: AiSnippetCardProps) {
  const date = snippet.updatedAt ?? snippet.date;
  const topics = snippet.topics.map((topic) =>
    titleCase(topic.replace(/-/g, " ")),
  );

  return (
    <article
      className={cn(
        "flex h-full flex-col rounded-xl border border-border/70 bg-card/40 p-5 transition-colors hover:border-border hover:bg-card/70",
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-muted-foreground">
        <span className="rounded-md border border-border/70 px-2 py-0.5 uppercase tracking-wide text-foreground/80">
          {snippet.language}
        </span>
        {snippet.featured ? (
          <span className="rounded-md border border-primary/30 bg-primary/10 px-2 py-0.5 text-foreground">
            Featured
          </span>
        ) : null}
        <span>{titleCase(snippet.difficulty)}</span>
      </div>

      <h2 className="mt-3 text-lg font-semibold leading-snug tracking-tight text-foreground">
        <LinkWrapper
          href={`/ai-snippets/${snippet.slug}`}
          className="underline-offset-4 hover:underline"
        >
          {snippet.title}
        </LinkWrapper>
      </h2>

      <p className="mt-2 flex-1 text-sm leading-6 text-muted-foreground">
        {snippet.description}
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
        {[...snippet.frameworks, ...topics].slice(0, 4).map((label) => (
          <span
            key={label}
            className="rounded-md border border-border/60 px-2 py-0.5"
          >
            {label}
          </span>
        ))}
      </div>

      <p className="mt-3 text-xs font-mono text-muted-foreground">
        <time dateTime={date}>{formatDate(date)}</time>
        {snippet.updatedAt && snippet.updatedAt !== snippet.date ? (
          <span> · updated</span>
        ) : null}
      </p>
    </article>
  );
}
