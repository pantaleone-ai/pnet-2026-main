"use client";

import { useSearchParams } from "next/navigation";
import { resolveContactIntent } from "@/lib/contact-intent";

export default function ContactContext() {
  const params = useSearchParams();
  const product = params.get("product");
  const intent = resolveContactIntent(params);

  if (product) {
    return (
      <p
        role="status"
        className="mx-auto max-w-2xl px-4 pt-4 text-sm text-muted-foreground"
      >
        Product inquiry: {product}. Tell me which plan fits and what you want to
        build — I reply within two business days.
      </p>
    );
  }
  if (!intent) return null;
  return (
    <p
      role="status"
      className="mx-auto max-w-2xl px-4 pt-4 text-sm text-muted-foreground"
    >
      {intent.description}
    </p>
  );
}
