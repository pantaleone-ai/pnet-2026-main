import LinkWrapper from "@/components/LinkWrapper";
import { cn } from "@/lib/utils";

export type BreadcrumbItem = {
  label: string;
  href?: string;
};

interface SnippetBreadcrumbsProps {
  items: BreadcrumbItem[];
  className?: string;
}

export default function SnippetBreadcrumbs({
  items,
  className,
}: SnippetBreadcrumbsProps) {
  return (
    <nav
      aria-label="Breadcrumb"
      className={cn("mx-auto w-full max-w-5xl px-6 text-left", className)}
    >
      <ol className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <li
              key={`${item.label}-${index}`}
              className="flex items-center gap-1.5"
            >
              {index > 0 ? <span aria-hidden="true">/</span> : null}
              {item.href && !isLast ? (
                <LinkWrapper
                  href={item.href}
                  className="underline-offset-4 hover:text-foreground hover:underline"
                >
                  {item.label}
                </LinkWrapper>
              ) : (
                <span
                  className={isLast ? "text-foreground" : undefined}
                  aria-current={isLast ? "page" : undefined}
                >
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
