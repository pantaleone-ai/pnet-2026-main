"use client";

import { useState } from "react";
import { CalendarIcon, MailIcon } from "lucide-react";

import ChatBrandIcon from "@/features/chat/ChatBrandIcon";
import { cn } from "@/lib/utils";

/**
 * Self-contained hero demonstration. Static example content rendered in
 * the production widget's visual language — no API calls, no claim of
 * live AI responses. Interactive: collapsible source attribution plus a
 * validated lead form with confirmation state.
 */
function SourcesRow() {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-3 border-t border-border pt-2">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
      >
        <span
          aria-hidden="true"
          className={cn(
            "inline-block text-[10px] transition-transform",
            open && "rotate-90",
          )}
        >
          ▶
        </span>
        Sources (1)
      </button>
      {open && (
        <a
          href="https://www.pantaleone.net/contact"
          className="mt-1.5 block text-xs underline underline-offset-4"
        >
          Visit us — hours and location
        </a>
      )}
    </div>
  );
}

function LeadForm() {
  const [date, setDate] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!date) {
      setError("Pick an event date.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Enter a valid email address.");
      return;
    }
    setError(null);
    setSent(true);
  }

  if (sent) {
    return (
      <p
        className="rounded-md border border-border bg-muted px-3 py-2.5 text-sm"
        role="status"
      >
        Inquiry sent — the team will confirm availability for {date}.
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2" noValidate={false}>
      <label className="flex items-center gap-2 rounded-md border border-border bg-background px-3 py-2">
        <CalendarIcon
          className="size-4 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
        <span className="sr-only">Event date</span>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          aria-label="Event date"
          className="w-full bg-transparent text-sm text-foreground outline-none"
        />
      </label>
      <label className="flex items-center gap-2 rounded-md border border-border bg-background px-3 py-2">
        <MailIcon
          className="size-4 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
        <span className="sr-only">Email address</span>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email address"
          autoComplete="email"
          aria-label="Email address"
          className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
      </label>
      {error && (
        <p className="text-xs text-destructive" role="alert">
          {error}
        </p>
      )}
      <button
        type="submit"
        className="inline-flex min-h-11 w-full items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
      >
        Send inquiry
      </button>
    </form>
  );
}

function CustomerBubble({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-end gap-2">
      <p className="max-w-[85%] rounded-lg border border-border bg-muted px-3 py-2 text-sm">
        {children}
      </p>
      <span aria-hidden="true" className="mt-1 shrink-0 text-muted-foreground">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          className="size-4"
          aria-hidden="true"
        >
          <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
          <circle cx="12" cy="7" r="4" />
        </svg>
      </span>
    </div>
  );
}

function AssistantBubble({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-start gap-2">
      <span aria-hidden="true" className="mt-1 shrink-0">
        <ChatBrandIcon className="size-4" />
      </span>
      <div className="max-w-[85%] rounded-lg border border-border bg-background px-3 py-2 text-sm">
        {children}
      </div>
    </div>
  );
}

export default function HeroDemo() {
  return (
    <div
      className="flex w-full flex-col overflow-hidden rounded-xl border border-border bg-card"
      aria-label="Chatbot demonstration"
    >
      <div className="flex items-center gap-3 border-b border-border px-4 py-3">
        <ChatBrandIcon className="size-5" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">
            Your business assistant
          </p>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span
              aria-hidden="true"
              className="inline-block size-2 rounded-full bg-green-500"
            />
            Online
          </p>
        </div>
        <span
          aria-hidden="true"
          className="text-lg leading-none text-muted-foreground"
        >
          ···
        </span>
      </div>
      <div className="flex flex-col gap-3 p-4">
        <CustomerBubble>Do you take walk-ins on Saturdays?</CustomerBubble>
        <AssistantBubble>
          <p>
            Yes — walk-ins are welcome Saturdays 9am–2pm. The Saturday exception
            we posted in March still applies on holiday weekends.
          </p>
          <SourcesRow />
        </AssistantBubble>
        <CustomerBubble>Can you handle a 200-guest wedding?</CustomerBubble>
        <AssistantBubble>
          <p className="mb-3">
            I can help with that. Share your event date and email, and the team
            will confirm availability.
          </p>
          <LeadForm />
        </AssistantBubble>
      </div>
    </div>
  );
}
