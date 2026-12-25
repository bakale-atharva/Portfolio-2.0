"use client";

import { useSmoothText, useUIMessages, type UIMessage } from "@convex-dev/agent/react";
import { ConvexProvider, ConvexReactClient, useMutation } from "convex/react";
import { ConvexError } from "convex/values";
import { ArrowUp, Bot, RotateCcw, Sparkles, X } from "lucide-react";
import React, { useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { api } from "@/convex/_generated/api";
import { recall, remember } from "@/lib/consent";

const VISITOR_STORAGE_KEY = "portfolio_twin_visitor_id";

const STARTER_PROMPTS = [
  "What projects have you built?",
  "What's your core tech stack?",
  "Tell me about your background",
  "Are you available for new work?",
];

function getOrCreateVisitorId(): string {
  if (typeof window === "undefined") return "anonymous";
  const existing = recall(VISITOR_STORAGE_KEY);
  if (existing) return existing;
  const generated =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `v_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  remember(VISITOR_STORAGE_KEY, generated);
  return generated;
}

export function openTwinDrawer() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("open-twin-drawer"));
  }
}

function TwinMessageBubble({ message }: { message: UIMessage }) {
  const isUser = message.role === "user";
  const [visibleText] = useSmoothText(message.text ?? "", {
    startStreaming: message.status === "streaming",
  });

  if (!visibleText && message.status !== "streaming" && message.status !== "failed") {
    return null;
  }

  return (
    <div className={`flex flex-col gap-1 ${isUser ? "items-end" : "items-start"}`}>
      <span className="signal-label text-[10px] text-faint">
        {isUser ? "YOU" : "ATHARVA'S AI TWIN"}
      </span>
      <div
        className={`max-w-[88%] px-3.5 py-2.5 text-[13.5px] leading-relaxed border ${
          isUser
            ? "inverted border-foreground"
            : "bg-tile border-rule text-foreground"
        }`}
      >
        {isUser ? (
          <p className="whitespace-pre-wrap">{visibleText}</p>
        ) : visibleText ? (
          <div className="prose prose-sm dark:prose-invert max-w-none [&_p]:my-1.5 [&_p:first-child]:mt-0 [&_p:last-child]:mb-0 [&_ul]:my-1.5 [&_ul]:pl-4 [&_ol]:my-1.5 [&_ol]:pl-4 [&_li]:my-0.5 [&_code]:font-mono [&_code]:text-[12px] [&_code]:bg-background/60 [&_code]:px-1 [&_code]:py-0.5">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {visibleText}
            </ReactMarkdown>
          </div>
        ) : message.status === "failed" ? (
          <span className="text-[13px] text-muted-foreground">
            I hit a temporary model snag while replying. Please try asking again in a moment.
          </span>
        ) : (
          <span className="data text-[12px] text-muted-foreground animate-pulse">
            THINKING...
          </span>
        )}
      </div>
    </div>
  );
}

function TwinDrawerInner({
  open,
  onOpenChange,
  ownerName,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ownerName: string;
}) {
  const [visitorId, setVisitorId] = useState<string>(() =>
    getOrCreateVisitorId(),
  );
  const [threadId, setThreadId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const startOrResumeThread = useMutation(api.twin.startOrResumeThread);
  const sendVisitorMessage = useMutation(api.twin.sendVisitorMessage);

  useEffect(() => {
    if (!open || !visitorId || threadId) return;
    let cancelled = false;
    startOrResumeThread({ visitorId })
      .then((res) => {
        if (!cancelled) setThreadId(res.threadId);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Could not initialize chat.",
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [open, visitorId, threadId, startOrResumeThread]);

  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  const { results: messages } = useUIMessages(
    api.twin.listTwinMessages,
    threadId ? { threadId } : "skip",
    { initialNumItems: 40, stream: true },
  );

  useEffect(() => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages?.length, open]);

  const handleSend = async (text?: string) => {
    const prompt = (text ?? input).trim();
    if (!prompt || !visitorId || !threadId || sending) return;

    setError(null);
    setSending(true);
    if (!text) setInput("");

    try {
      await sendVisitorMessage({ visitorId, threadId, prompt });
    } catch (err) {
      const msg =
        err instanceof ConvexError
          ? String(err.data)
          : err instanceof Error
            ? err.message
            : "Failed to send message.";
      setError(
        msg.toLowerCase().includes("rate limit")
          ? "Slow down a bit — please wait a few seconds before sending another message."
          : msg,
      );
      if (!text) setInput(prompt);
    } finally {
      setSending(false);
    }
  };

  const handleNewChat = async () => {
    if (!visitorId) return;
    setError(null);
    try {
      const res = await startOrResumeThread({ visitorId, forceNew: true });
      setThreadId(res.threadId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reset chat.");
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-background/60 backdrop-blur-[2px]"
      onClick={() => onOpenChange(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Atharva's AI Twin"
    >
      <div
        className="w-full max-w-md h-full border-l border-rule bg-background flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="h-12 px-4 border-b border-rule flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inverted inline-flex size-6 items-center justify-center shrink-0">
              <Bot className="size-3.5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="text-[13.5px] font-semibold tracking-[-0.02em] leading-none truncate">
                {ownerName.split(" ")[0]}&apos;s AI Twin
              </div>
              <div className="data text-[10px] text-muted-foreground mt-0.5 flex items-center gap-1.5">
                <span className="inline-block size-1.5 bg-foreground" />
                <span>FIRST-PERSON RAG</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleNewChat}
              className="inline-flex items-center gap-1 h-7 px-2 border border-rule text-[11px] data text-muted-foreground hover:border-foreground hover:text-foreground transition-colors cursor-pointer"
              title="Start new conversation"
            >
              <RotateCcw className="size-3" aria-hidden="true" />
              <span>NEW</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="inline-flex items-center justify-center size-7 border border-rule text-muted-foreground hover:border-foreground hover:text-foreground transition-colors cursor-pointer"
              aria-label="Close AI Twin drawer"
            >
              <X className="size-3.5" />
            </button>
          </div>
        </div>

        {/* Messages */}
        <div
          ref={scrollRef}
          data-lenis-prevent
          className="flex-1 overflow-y-auto p-4 space-y-4"
        >
          {(!messages || messages.length === 0) && (
            <div className="space-y-4 py-2">
              <div className="border border-rule bg-tile p-3.5 space-y-2">
                <div className="signal-label text-[10px] text-muted-foreground">
                  INTRO
                </div>
                <p className="text-[13.5px] leading-relaxed text-foreground">
                  Hey — I&apos;m {ownerName.split(" ")[0]}&apos;s AI Twin. Ask me
                  anything about my projects, engineering background, tech
                  stack, or availability.
                </p>
                <p className="data text-[11px] text-muted-foreground">
                  Scope: strictly questions about {ownerName.split(" ")[0]}.
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="signal-label text-[10px] text-faint">
                  SUGGESTED PROMPTS
                </div>
                <div className="grid gap-1.5">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => handleSend(prompt)}
                      className="text-left px-3 py-2 border border-rule bg-background hover:border-foreground hover:bg-tile text-[13px] text-foreground transition-colors cursor-pointer flex items-center justify-between gap-2"
                    >
                      <span>{prompt}</span>
                      <Sparkles className="size-3 text-muted-foreground shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {messages?.map((msg) => (
            <TwinMessageBubble key={msg.key} message={msg} />
          ))}
        </div>

        {/* Error */}
        {error && (
          <div className="px-4 py-2 border-t border-rule bg-destructive/10 text-destructive text-[12px]">
            {error}
          </div>
        )}

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSend();
          }}
          className="border-t border-rule p-3 bg-background shrink-0"
        >
          <div className="flex items-center gap-2 border border-rule bg-tile px-3 py-2 focus-within:border-foreground transition-colors">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void handleSend();
                }
              }}
              placeholder={`Ask ${ownerName.split(" ")[0]}'s AI Twin...`}
              rows={1}
              maxLength={1000}
              className="flex-1 resize-none bg-transparent py-1 text-[13.5px] leading-5 text-foreground placeholder:text-muted-foreground focus:outline-none max-h-28"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending || !threadId}
              className="inline-flex items-center justify-center size-7 bg-primary text-primary-foreground hover:bg-primary/85 disabled:opacity-40 transition-colors cursor-pointer shrink-0"
              aria-label="Send message"
            >
              <ArrowUp className="size-3.5" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function TwinDrawer({ ownerName }: { ownerName: string }) {
  const [open, setOpen] = useState(false);

  const convexClient = useMemo(() => {
    const url = process.env.NEXT_PUBLIC_CONVEX_URL;
    return url ? new ConvexReactClient(url) : null;
  }, []);

  useEffect(() => {
    const handler = () => setOpen(true);
    window.addEventListener("open-twin-drawer", handler);
    return () => window.removeEventListener("open-twin-drawer", handler);
  }, []);

  if (!convexClient) return null;

  return (
    <ConvexProvider client={convexClient}>
      {/* Floating Datamatics trigger */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="twin-trigger fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 h-9 px-3.5 border border-foreground bg-background text-foreground hover:bg-primary hover:text-primary-foreground transition-colors cursor-pointer"
        aria-label="Ask Atharva's AI Twin"
      >
        <Bot className="size-3.5" aria-hidden="true" />
        <span className="data text-[12px] font-medium">ASK AI TWIN</span>
      </button>

      <TwinDrawerInner
        open={open}
        onOpenChange={setOpen}
        ownerName={ownerName}
      />
    </ConvexProvider>
  );
}
