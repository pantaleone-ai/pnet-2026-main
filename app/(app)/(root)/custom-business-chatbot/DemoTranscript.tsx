"use client";

import ChatTranscript from "@/features/chat/ChatTranscript";
import type { ChatMessage } from "@/features/chat/store";

/**
 * Static product demonstration rendered with the real chat transcript —
 * same bubbles, sources, and markdown as the production widget. Content
 * is illustrative (a bakery example); no backend calls, no invented
 * capabilities. Links point only at real pantaleone.net routes.
 */
const DEMO_MESSAGES: ChatMessage[] = [
  {
    role: "user",
    content: "Do you take walk-ins on Saturdays?",
  },
  {
    role: "assistant",
    content:
      "Yes — walk-ins are welcome Saturdays 9am–2pm. The Saturday exception we posted in March still applies on holiday weekends.",
    sources: [
      {
        title: "Visit us",
        type: "page",
        url: "https://www.pantaleone.net/contact",
      },
    ],
  },
  {
    role: "user",
    content: "Can you handle a 200-guest wedding?",
  },
  {
    role: "assistant",
    content:
      "I could not find catering capacity for events that large in the pages I know. Leave your name and email and the owner will confirm directly — what date are you considering?",
  },
];

export default function DemoTranscript() {
  return (
    <div className="flex flex-col gap-2">
      <div className="max-h-[420px] overflow-hidden rounded-lg border border-border bg-background p-4">
        <ChatTranscript messages={DEMO_MESSAGES} streaming={false} />
      </div>
      <p className="text-xs text-muted-foreground">
        Illustrative conversation, rendered in the real widget style. Your
        assistant answers from your pages, in your voice.
      </p>
    </div>
  );
}
