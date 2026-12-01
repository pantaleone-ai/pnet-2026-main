"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";

export default function InstallSection({
  publicId,
  baseUrl,
  lastSeenAt,
  isPublished,
}: {
  publicId: string;
  baseUrl: string;
  lastSeenAt: string | null;
  isPublished: boolean;
}) {
  const [copied, setCopied] = useState(false);
  // publicId is server-generated (hex), but treat it as untrusted for the
  // snippet so a malformed value can never break out of the attribute.
  const safePublicId = publicId.replace(/[^A-Za-z0-9_-]/g, "");
  const safeBase = baseUrl.replace(/\/$/, "");
  const snippet = `<script src="${safeBase}/embed/v1.js" data-public-id="${safePublicId}" async></script>`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  if (!isPublished) {
    return (
      <section className="rounded-lg border border-border p-4 flex flex-col gap-2">
        <h2 className="text-lg font-medium">Install</h2>
        <p className="text-sm text-muted-foreground">
          Publish your assistant first.
        </p>
      </section>
    );
  }

  return (
    <section className="rounded-lg border border-border p-4 flex flex-col gap-3">
      <h2 className="text-lg font-medium">Install</h2>
      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium">Hosted page</p>
        <a
          href={`/c/${safePublicId}`}
          target="_blank"
          rel="noreferrer"
          className="text-sm underline underline-offset-4 break-all"
        >
          {safeBase}/c/{safePublicId}
        </a>
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium">Embed on your website</p>
        <code className="block rounded-md bg-muted p-3 text-xs break-all">
          {snippet}
        </code>
        <div>
          <Button size="sm" variant="outline" onClick={copy}>
            {copied ? "Copied" : "Copy snippet"}
          </Button>
        </div>
      </div>
      <p className="text-sm text-muted-foreground" role="status">
        {lastSeenAt
          ? `Installed — last widget ping ${new Date(lastSeenAt).toLocaleString()}.`
          : "Not installed yet — paste the snippet and open the widget once to verify."}
      </p>
    </section>
  );
}
