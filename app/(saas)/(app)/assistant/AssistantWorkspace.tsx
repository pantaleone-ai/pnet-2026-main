"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import TenantChat from "@/features/chat/TenantChat";
import InstallSection from "./InstallSection";
import { Tabs } from "./Tabs";

export interface AssistantChatbot {
  id: string;
  name: string;
  description: string | null;
  status: string;
  publicId: string;
  welcomeMessage: string | null;
  leadCaptureMode: string;
  appearance: { theme?: string; launcherPosition?: string };
}

export interface AssistantSettings {
  tone: string | null;
  systemInstructions: string | null;
  suggestedQuestions: string[];
  fallbackMessage: string | null;
  topK: number | null;
}

export interface AssistantSource {
  id: string;
  name: string;
  sourceType: string;
  status: string;
  linked: boolean;
}

export interface AssistantWorkspaceInitial {
  chatbot: AssistantChatbot;
  settings: AssistantSettings;
  sources: AssistantSource[];
  /** Saved values the preview renders (never draft edits). */
  savedWelcome: string | null;
  savedSuggested: string[];
  install: {
    baseUrl: string;
    lastSeenAt: string | null;
  };
  updatedAt: string | null;
}

const TABS = [
  { id: "general", label: "General" },
  { id: "behavior", label: "Behavior" },
  { id: "knowledge", label: "Knowledge" },
  { id: "appearance", label: "Appearance" },
  { id: "install", label: "Install" },
] as const;

type TabId = (typeof TABS)[number]["id"];

function snapshot(v: object): string {
  return JSON.stringify(v);
}

/**
 * Tabbed configuration workspace. Same APIs, validation, and limits as
 * the previous stacked form (PATCH /api/chatbots/[id], PUT settings,
 * link/unlink sources, publish 409 when no ready source) — only the
 * organization changed. Preview always renders the SAVED configuration
 * via the same preview endpoint the old Test panel used.
 */
export default function AssistantWorkspace({
  initial,
}: {
  initial: AssistantWorkspaceInitial;
}) {
  const router = useRouter();
  const { chatbot, settings, sources } = initial;

  const [tab, setTab] = useState<TabId>("general");
  const [name, setName] = useState(chatbot.name);
  const [description, setDescription] = useState(chatbot.description ?? "");
  const [welcomeMessage, setWelcomeMessage] = useState(
    chatbot.welcomeMessage ?? "",
  );
  const [leadCaptureMode, setLeadCaptureMode] = useState(
    chatbot.leadCaptureMode,
  );
  const [theme, setTheme] = useState(chatbot.appearance.theme ?? "auto");
  const [launcherPosition, setLauncherPosition] = useState(
    chatbot.appearance.launcherPosition ?? "right",
  );
  const [tone, setTone] = useState(settings.tone ?? "");
  const [instructions, setInstructions] = useState(
    settings.systemInstructions ?? "",
  );
  const [suggested, setSuggested] = useState(
    settings.suggestedQuestions.join("\n"),
  );
  const [fallbackMessage, setFallbackMessage] = useState(
    settings.fallbackMessage ?? "",
  );
  const [linked, setLinked] = useState<Record<string, boolean>>(
    Object.fromEntries(sources.map((s) => [s.id, s.linked])),
  );
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState<"save" | "publish" | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const baseline = useRef(
    snapshot({
      name,
      description,
      welcomeMessage,
      leadCaptureMode,
      theme,
      launcherPosition,
      tone,
      instructions,
      suggested,
      fallbackMessage,
      linked,
    }),
  );

  const current = useMemo(
    () =>
      snapshot({
        name,
        description,
        welcomeMessage,
        leadCaptureMode,
        theme,
        launcherPosition,
        tone,
        instructions,
        suggested,
        fallbackMessage,
        linked,
      }),
    [
      name,
      description,
      welcomeMessage,
      leadCaptureMode,
      theme,
      launcherPosition,
      tone,
      instructions,
      suggested,
      fallbackMessage,
      linked,
    ],
  );
  const dirty = current !== baseline.current;
  const suggestedCount = suggested
    .split("\n")
    .map((q) => q.trim())
    .filter(Boolean).length;
  const isPublished = chatbot.status === "published";

  async function call(path: string, init?: RequestInit) {
    const res = await fetch(path, init);
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) throw new Error(data.error || "Request failed.");
  }

  async function saveAll() {
    if (pending) return;
    setError(null);
    setNotice(null);
    setPending("save");
    try {
      const suggestedQuestions = suggested
        .split("\n")
        .map((q) => q.trim())
        .filter(Boolean)
        .slice(0, 6);
      await call(`/api/chatbots/${chatbot.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim() || null,
          welcomeMessage: welcomeMessage.trim() || null,
          leadCaptureMode,
          appearance: { theme, launcherPosition },
        }),
      });
      await call(`/api/chatbots/${chatbot.id}/settings`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tone: tone.trim() || null,
          systemInstructions: instructions.trim() || null,
          suggestedQuestions,
          fallbackMessage: fallbackMessage.trim() || undefined,
        }),
      });
      for (const s of sources) {
        const want = linked[s.id] ?? s.linked;
        if (want === s.linked) continue;
        if (want) {
          await call(`/api/chatbots/${chatbot.id}/sources/${s.id}`, {
            method: "POST",
          });
        } else {
          await call(`/api/chatbots/${chatbot.id}/sources/${s.id}`, {
            method: "DELETE",
          });
        }
      }
      baseline.current = snapshot({
        name,
        description,
        welcomeMessage,
        leadCaptureMode,
        theme,
        launcherPosition,
        tone,
        instructions,
        suggested,
        fallbackMessage,
        linked,
      });
      setNotice("Saved.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setPending(null);
    }
  }

  async function setPublish(publish: boolean) {
    if (pending) return;
    setError(null);
    setNotice(null);
    setPending("publish");
    try {
      await call(`/api/chatbots/${chatbot.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: publish ? "published" : "draft" }),
      });
      setNotice(
        publish
          ? "Published. Your assistant is live."
          : "Unpublished. Visitors see nothing until you republish.",
      );
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not change status.");
    } finally {
      setPending(null);
    }
  }

  const selectClass =
    "border-input bg-background ring-offset-background flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

  const preview = (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <p className="text-xs text-muted-foreground">
        Saved configuration{isPublished ? " (live)" : " (draft)"} — tests are
        not saved and do not count toward usage.
      </p>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <TenantChat
          publicId={chatbot.id}
          endpoint={`/api/chatbots/${chatbot.id}/preview`}
          compact
          config={{
            name: chatbot.name,
            welcomeMessage: initial.savedWelcome,
            suggestedQuestions: initial.savedSuggested,
          }}
        />
      </div>
    </div>
  );

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="text-sm text-muted-foreground">
          <Link href="/dashboard" className="underline underline-offset-4">
            Dashboard
          </Link>{" "}
          ·{" "}
          <Link href="/knowledge" className="underline underline-offset-4">
            Knowledge
          </Link>
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">
            {chatbot.name}
          </h1>
          <span
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"
            aria-label={isPublished ? "Published" : "Draft"}
          >
            <span
              aria-hidden="true"
              className={`inline-block h-2 w-2 rounded-full ${isPublished ? "bg-foreground" : "border border-muted-foreground"}`}
            />
            {isPublished ? "Published" : "Draft"}
          </span>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          Configure how your assistant talks, what it knows, and when it goes
          live.
          {initial.updatedAt && (
            <> Last updated {new Date(initial.updatedAt).toLocaleString()}.</>
          )}
        </p>
      </div>

      <Tabs
        tabs={[...TABS]}
        active={tab}
        onChange={(id) => setTab(id as TabId)}
      />

      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}{" "}
          {/subscription|plan/i.test(error) && (
            <Link href="/plans" className="underline underline-offset-4">
              Choose a plan to start your trial
            </Link>
          )}
        </p>
      )}
      {notice && (
        <p className="text-sm text-muted-foreground" role="status">
          {notice}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,380px)]">
        <div className="flex min-w-0 flex-col gap-6 pb-24 lg:pb-0">
          {tab === "general" && (
            <section
              aria-label="General"
              className="rounded-lg border border-border p-4 flex flex-col gap-3"
            >
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="asst-name">Name</Label>
                <Input
                  id="asst-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={120}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="asst-desc">Description (internal note)</Label>
                <Input
                  id="asst-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={2000}
                  placeholder="Answers questions for the bakery site"
                />
                <p className="text-xs text-muted-foreground">
                  Never shown to visitors.
                </p>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="asst-welcome">Welcome message</Label>
                <Input
                  id="asst-welcome"
                  value={welcomeMessage}
                  onChange={(e) => setWelcomeMessage(e.target.value)}
                  maxLength={500}
                  placeholder="Hi! Ask me anything about our menu."
                />
              </div>
            </section>
          )}

          {tab === "behavior" && (
            <div className="flex flex-col gap-6">
              <section
                aria-label="Conversation"
                className="rounded-lg border border-border p-4 flex flex-col gap-3"
              >
                <h2 className="text-sm font-medium">Conversation</h2>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="asst-tone">Tone</Label>
                  <Input
                    id="asst-tone"
                    value={tone}
                    onChange={(e) => setTone(e.target.value)}
                    maxLength={300}
                    placeholder="friendly and concise"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="asst-instructions">
                    Business instructions
                  </Label>
                  <Textarea
                    id="asst-instructions"
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    maxLength={2000}
                    rows={3}
                    placeholder="Always mention holiday hours in December."
                  />
                  <p className="text-xs text-muted-foreground">
                    Appended to the system prompt. Keep it short and factual.
                  </p>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="asst-suggested">
                    Suggested questions ({suggestedCount}/6)
                  </Label>
                  <Textarea
                    id="asst-suggested"
                    value={suggested}
                    onChange={(e) => setSuggested(e.target.value)}
                    rows={3}
                    placeholder={"What are your hours?\nDo you ship?"}
                  />
                  <p className="text-xs text-muted-foreground">
                    One per line, in display order.
                  </p>
                </div>
              </section>
              <section
                aria-label="Response handling"
                className="rounded-lg border border-border p-4 flex flex-col gap-3"
              >
                <h2 className="text-sm font-medium">Response handling</h2>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="asst-fallback">Fallback message</Label>
                  <Input
                    id="asst-fallback"
                    value={fallbackMessage}
                    onChange={(e) => setFallbackMessage(e.target.value)}
                    maxLength={500}
                    placeholder="Leave blank for the default."
                  />
                </div>
              </section>
              <section
                aria-label="Lead generation"
                className="rounded-lg border border-border p-4 flex flex-col gap-3"
              >
                <h2 className="text-sm font-medium">Lead generation</h2>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="asst-lead">Lead capture</Label>
                  <select
                    id="asst-lead"
                    value={leadCaptureMode}
                    onChange={(e) => setLeadCaptureMode(e.target.value)}
                    className={selectClass}
                  >
                    <option value="contact">
                      Contact mode — ask when it looks like buying intent
                    </option>
                    <option value="always">
                      Always — offer contact details in every conversation
                    </option>
                    <option value="off">Off — never ask</option>
                  </select>
                </div>
              </section>
            </div>
          )}

          {tab === "knowledge" && (
            <section
              aria-label="Knowledge"
              className="rounded-lg border border-border p-4 flex flex-col gap-3"
            >
              <p className="text-sm text-muted-foreground">
                Only selected sources feed this assistant.
              </p>
              {sources.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  No sources yet.{" "}
                  <Link
                    href="/knowledge"
                    className="underline underline-offset-4"
                  >
                    Add some on the knowledge page first.
                  </Link>
                </p>
              )}
              {sources.map((s) => (
                <label key={s.id} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={linked[s.id] ?? s.linked}
                    onChange={(e) =>
                      setLinked({ ...linked, [s.id]: e.target.checked })
                    }
                    className="h-4 w-4"
                  />
                  <span className="font-medium">{s.name}</span>
                  <span className="text-muted-foreground">
                    · {s.sourceType} · {s.status}
                  </span>
                </label>
              ))}
              <Separator />
              <p className="text-xs text-muted-foreground">
                Publishing requires at least one ready source — enforced when
                you publish.{" "}
                <Link
                  href="/knowledge"
                  className="underline underline-offset-4"
                >
                  Manage sources
                </Link>
              </p>
            </section>
          )}

          {tab === "appearance" && (
            <section
              aria-label="Appearance"
              className="rounded-lg border border-border p-4 flex flex-col gap-3"
            >
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="asst-theme">Theme</Label>
                <select
                  id="asst-theme"
                  value={theme}
                  onChange={(e) => setTheme(e.target.value)}
                  className={selectClass}
                >
                  <option value="auto">Auto (follow the site)</option>
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="asst-pos">Launcher position</Label>
                <select
                  id="asst-pos"
                  value={launcherPosition}
                  onChange={(e) => setLauncherPosition(e.target.value)}
                  className={selectClass}
                >
                  <option value="right">Bottom right</option>
                  <option value="left">Bottom left</option>
                </select>
                <p className="text-xs text-muted-foreground" aria-live="polite">
                  Launcher appears at the bottom{" "}
                  {launcherPosition === "left" ? "left" : "right"} of visitor
                  pages.
                </p>
              </div>
            </section>
          )}

          {tab === "install" && (
            <InstallSection
              publicId={chatbot.publicId}
              baseUrl={initial.install.baseUrl}
              lastSeenAt={initial.install.lastSeenAt}
              isPublished={isPublished}
            />
          )}
        </div>

        <aside
          aria-label="Assistant preview"
          className="hidden min-h-[480px] flex-col rounded-lg border border-border p-4 lg:sticky lg:top-6 lg:flex lg:max-h-[calc(100vh-3rem)]"
        >
          <h2 className="text-sm font-medium">Preview</h2>
          {preview}
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 lg:sticky lg:bottom-6 lg:rounded-lg lg:border">
        <div
          className="mx-auto flex w-full max-w-5xl flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center lg:px-4"
          style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
        >
          <p className="text-xs text-muted-foreground sm:flex-1" role="status">
            {pending === "save"
              ? "Saving…"
              : pending === "publish"
                ? "Working…"
                : dirty
                  ? "Unsaved changes."
                  : "Saved."}
          </p>
          <div className="flex gap-2">
            <Sheet open={previewOpen} onOpenChange={setPreviewOpen}>
              <SheetTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1 sm:flex-none lg:hidden"
                >
                  Preview
                </Button>
              </SheetTrigger>
              <SheetContent
                side="bottom"
                className="flex h-[92dvh] flex-col"
                aria-label="Assistant preview"
              >
                <SheetHeader className="text-left">
                  <SheetTitle className="text-base">Preview</SheetTitle>
                </SheetHeader>
                <div className="flex min-h-0 flex-1 flex-col">{preview}</div>
              </SheetContent>
            </Sheet>
            <Button
              type="button"
              onClick={saveAll}
              disabled={pending !== null || !dirty || !name.trim()}
              className="flex-1 sm:flex-none"
            >
              {pending === "save" ? "Saving…" : "Save changes"}
            </Button>
            {isPublished ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => setPublish(false)}
                disabled={pending !== null}
                className="flex-1 sm:flex-none"
              >
                {pending === "publish" ? "Working…" : "Unpublish"}
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                onClick={() => setPublish(true)}
                disabled={pending !== null}
                className="flex-1 sm:flex-none"
              >
                {pending === "publish" ? "Working…" : "Publish"}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
