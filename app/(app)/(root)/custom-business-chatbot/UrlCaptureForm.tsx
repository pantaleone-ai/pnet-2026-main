"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRightIcon, Link2Icon } from "lucide-react";

import { track } from "@/lib/analytics";

/**
 * Website URL capture → signup handoff. The value travels as the
 * `website` query param (server-readable, bookmarkable) — never
 * localStorage-only — so signup and later onboarding can pick it up.
 */
export default function UrlCaptureForm({
  id,
  buttonLabel = "Get my assistant",
}: {
  id: string;
  buttonLabel?: string;
}) {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  function normalize(raw: string): string | null {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const withScheme =
      trimmed.startsWith("http://") || trimmed.startsWith("https://")
        ? trimmed
        : `https://${trimmed}`;
    try {
      const url = new URL(withScheme);
      if (url.protocol !== "http:" && url.protocol !== "https:") return null;
      if (!url.hostname.includes(".")) return null;
      return url.hostname + (url.pathname === "/" ? "" : url.pathname);
    } catch {
      return null;
    }
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const normalized = normalize(value);
    if (!normalized) {
      setError("Enter your website address, e.g. acmebakery.com.");
      return;
    }
    setError(null);
    track.lead(`chatbot-url-capture:${id}`);
    router.push(`/signup?website=${encodeURIComponent(normalized)}`);
  }

  return (
    <form onSubmit={onSubmit} className="flex w-full max-w-xl flex-col gap-2">
      <div className="flex flex-col gap-2 sm:flex-row">
        <label htmlFor={id} className="sr-only">
          Your website address
        </label>
        <div className="border-input bg-background ring-offset-background focus-within:ring-ring flex h-12 flex-1 items-center gap-2 rounded-md border px-3 py-2 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2">
          <Link2Icon
            className="size-4 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            id={id}
            type="text"
            inputMode="url"
            autoComplete="url"
            placeholder="https://yourbusiness.com"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="placeholder:text-muted-foreground w-full bg-transparent text-sm outline-none"
          />
        </div>
        <button
          type="submit"
          className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex h-12 shrink-0 items-center justify-center gap-1.5 rounded-md px-6 text-sm font-medium whitespace-nowrap transition-colors"
        >
          {buttonLabel}
          <ArrowRightIcon className="size-4" aria-hidden="true" />
        </button>
      </div>
      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        Free to set up and test — pay only when you publish. No credit card to
        start; your site becomes the demo.
      </p>
    </form>
  );
}
