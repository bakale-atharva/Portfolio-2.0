"use client";

import type { EveMessage } from "eve/client";
import { activeTurn, idle } from "eve/events";
import { useEveAgent } from "eve/react";
import { ArrowRight, ArrowUp, Square, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { recall, remember } from "@/lib/consent";
import type { Enquiry } from "@/lib/enquiry";
import { projectPath } from "@/lib/project";
import { isKnownLink, twinAction, type TwinSite } from "@/lib/twinActions";
import { MAX_MESSAGE_LENGTH, REFUSAL } from "@/lib/twinChat";
import { twinProblem, type TwinProblem } from "@/lib/twinProblem";
import { visitorPass } from "@/lib/visitorPass";

export interface TwinChatProps {
  name: string;
  site: TwinSite;
  open: boolean;
  onClose: () => void;
  onGo: (href: string, enquiry?: Enquiry) => void;
}

const STARTERS = [
  "What have you built?",
  "Can you rescue my unfinished app?",
  "What's your main tech stack?",
  "Are you available for new work?",
];

const PROBLEMS: Record<Exclude<TwinProblem, "off topic">, string> = {
  "slow down": "That's a lot of messages. Wait a few minutes, then try again.",
  resting: "The Twin is resting right now. The contact form still works.",
  ended: "This chat has ended, because it was quiet for a while.",
  failed: "That didn't work. Try again, or use the contact form.",
};

/** A message the Twin refused. It never reached the chat, so we keep it here. */
interface Refused {
  id: number;
  text: string;
  /** The message it came after, if any. */
  after: string | undefined;
}

function Bubble({ by, children }: { by: "you" | "twin"; children: ReactNode }) {
  const mine = by === "you";
  return (
    <div className={`flex flex-col gap-1.5 ${mine ? "items-end" : "items-start"}`}>
      <span className="text-[12px] text-muted-foreground">
        {mine ? "You" : "AI Twin"}
      </span>
      <div
        className={`max-w-[88%] border px-3.5 py-2.5 text-[14px] leading-6 wrap-anywhere ${
          mine ? "inverted border-foreground whitespace-pre-wrap" : "border-rule bg-tile"
        }`}
      >
        {children}
      </div>
    </div>
  );
}

function Reply({ text, site, onGo }: { text: string } & Pick<TwinChatProps, "site" | "onGo">) {
  return (
    <Bubble by="twin">
      <div className="space-y-2 [&_li]:my-0.5 [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          // A picture could call an outside address by itself.
          disallowedElements={["img"]}
          components={{
            a: ({ href, children }) => {
              if (!isKnownLink(href, site)) return <>{children}</>;
              return href?.startsWith("/") ? (
                <a
                  href={href}
                  onClick={(event) => {
                    event.preventDefault();
                    onGo(href);
                  }}
                  className="underline"
                >
                  {children}
                </a>
              ) : (
                <a href={href} target="_blank" rel="noopener noreferrer" className="underline">
                  {children}
                  <span className="sr-only">, opens in a new tab</span>
                </a>
              );
            },
          }}
        >
          {text}
        </ReactMarkdown>
      </div>
    </Bubble>
  );
}

function Action({
  tool,
  output,
  site,
  onGo,
}: { tool: string; output: unknown } & Pick<TwinChatProps, "site" | "onGo">) {
  const action = twinAction(tool, output, site);
  switch (action?.kind) {
    case "projects":
      return (
        <ul aria-label="Projects" className="border border-rule">
          {action.projects.map(({ slug, title, summary, year }) => (
            <li key={slug} className="border-b border-rule last:border-b-0">
              <a
                href={projectPath(slug)}
                onClick={(event) => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey) return;
                  event.preventDefault();
                  onGo(projectPath(slug));
                }}
                className="group block p-3.5 hover:bg-tile"
              >
                <span className="flex items-baseline justify-between gap-3">
                  <span className="text-[15px] font-semibold tracking-[-0.02em] group-hover:underline">
                    {title}
                  </span>
                  <span className="data shrink-0 text-[12px] text-muted-foreground">
                    {year}
                  </span>
                </span>
                <span className="mt-1 line-clamp-2 text-[13px] leading-5 text-muted-foreground">
                  {summary}
                </span>
              </a>
            </li>
          ))}
        </ul>
      );
    case "place":
      return (
        <button type="button" onClick={() => onGo(action.href)} className="twin-button">
          {action.label}
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </button>
      );
    case "draft":
      return (
        <div className="space-y-3 border border-foreground p-3.5">
          <p className="text-[12px] text-muted-foreground">
            Draft message{action.enquiry.service && `, about ${action.enquiry.service}`}
          </p>
          <p className="text-[14px] leading-6 wrap-anywhere whitespace-pre-wrap">
            {action.enquiry.draft}
          </p>
          <button
            type="button"
            onClick={() => onGo("/#contact", action.enquiry)}
            className="twin-button"
          >
            Edit in the contact form
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </button>
          <p className="text-[12px] text-muted-foreground">
            Nothing is sent until you press Send there.
          </p>
        </div>
      );
    default:
      return null;
  }
}

const textOf = (message: EveMessage | undefined) =>
  message?.parts
    .map((part) => (part.type === "text" ? part.text : ""))
    .join("")
    .trim() ?? "";

function savedChat() {
  const sessionId = recall("twin_chat");
  return sessionId ? { sessionId, streamIndex: 0 } : undefined;
}

/**
 * eve keeps asking for a chat it can't find, for up to a minute, because a new
 * one can take a moment to appear. One we remember is simply gone.
 */
const givingUpOn =
  (sessionId: string): typeof fetch =>
  async (input, init) => {
    const response = await fetch(input, init);
    const url = input instanceof Request ? input.url : String(input);
    return response.status === 404 && url.includes(sessionId)
      ? new Response(response.body, { status: 410, headers: response.headers })
      : response;
  };

export function TwinChat({ name, site, open, onClose, onGo }: TwinChatProps) {
  const first = name.split(" ")[0];
  const [saved] = useState(savedChat);
  const [savedFetch] = useState(() => saved && givingUpOn(saved.sessionId));
  const [input, setInput] = useState("");
  const [refused, setRefused] = useState<Refused[]>([]);
  const [problem, setProblem] = useState<Exclude<TwinProblem, "off topic"> | null>(null);
  /** What "Try again" sends. */
  const [unanswered, setUnanswered] = useState("");
  const [stopping, setStopping] = useState(false);

  const agent = useEveAgent({
    auth: { bearer: visitorPass },
    initialSession: saved,
    resume: !!saved,
    fetch: savedFetch,
    // An open stream between messages would use up the free plan for nothing.
    followWhile: (view) => !idle(view) || activeTurn(view) !== undefined,
    onSessionChange: (session) => remember("twin_chat", session?.sessionId ?? ""),
    onError: (error) => {
      const reason = twinProblem(error);
      // `send` explains a refusal itself.
      if (reason !== "off topic") setProblem(reason);
    },
  });

  // A message that failed to send is shown by us, not by eve.
  const messages = agent.messages.filter(({ metadata }) => metadata?.status !== "failed");
  const last = messages.at(-1);
  const busy = agent.status === "busy";
  const waiting = busy && !(last?.role === "assistant" && textOf(last));
  const empty = messages.length === 0 && refused.length === 0 && !unanswered;
  const stopped =
    agent.status === "idle" && !problem && !!last && !(last.role === "assistant" && textOf(last));

  const inputRef = useRef<HTMLTextAreaElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const atEnd = useRef(true);

  useEffect(() => {
    // On a phone this would open the keyboard over the suggestions.
    if (open && window.matchMedia("(pointer: fine)").matches) inputRef.current?.focus();
  }, [open]);

  // Follows a reply as it grows, unless the visitor has scrolled up to read.
  useEffect(() => {
    const log = logRef.current;
    if (log && atEnd.current) log.scrollTop = log.scrollHeight;
  }, [agent.messages, agent.status, refused, problem, open]);

  const send = async (raw: string) => {
    const text = raw.trim();
    if (!text || agent.status !== "idle") return;
    const after = last?.id;
    // `empty` with a problem: the chat we remembered can't be opened any more.
    if (problem === "ended" || (problem && empty)) {
      agent.newSession();
      setRefused([]);
    }
    setProblem(null);
    setUnanswered("");
    setInput("");
    atEnd.current = true;
    try {
      await agent.send(text);
    } catch (error) {
      const reason = twinProblem(error);
      if (reason === "off topic") {
        setRefused((all) => [...all, { id: all.length, text, after }]);
      } else {
        setProblem(reason);
        setUnanswered(text);
      }
    }
  };

  const stop = async () => {
    setStopping(true);
    // If it can't be stopped, the reply simply finishes.
    await agent.cancel().catch(() => {});
    setStopping(false);
  };

  const startAgain = () => {
    agent.newSession();
    setRefused([]);
    setProblem(null);
    setUnanswered("");
    inputRef.current?.focus();
  };

  const refusedAfter = (id: string | undefined) =>
    refused
      .filter(({ after }) => after === id)
      .map(({ id, text }) => (
        <div key={`refused-${id}`} className="space-y-5">
          <Bubble by="you">{text}</Bubble>
          <Bubble by="twin">{REFUSAL}</Bubble>
        </div>
      ));

  const lastQuestion =
    unanswered || textOf(messages.findLast(({ role }) => role === "user"));

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-rule py-1.5 pr-1.5 pl-4">
        <h2 className="truncate text-[15px] font-semibold tracking-[-0.02em]">
          {first}&apos;s AI Twin
        </h2>
        <div className="flex items-center">
          {!empty && (
            <button
              type="button"
              onClick={startAgain}
              disabled={agent.status === "resuming"}
              className="inline-flex min-h-11 cursor-pointer items-center px-3 text-[13px] text-muted-foreground hover:text-foreground disabled:opacity-40"
            >
              New chat
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close the chat"
            className="inline-flex size-11 cursor-pointer items-center justify-center text-muted-foreground hover:text-foreground"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        ref={logRef}
        role="log"
        aria-label="Chat"
        aria-busy={busy}
        // Lets the keyboard scroll it.
        tabIndex={0}
        onScroll={({ currentTarget: log }) => {
          atEnd.current = log.scrollHeight - log.scrollTop - log.clientHeight < 60;
        }}
        className="flex-1 space-y-5 overflow-y-auto overscroll-contain p-4"
      >
        {empty && agent.status !== "resuming" && (
          <div className="space-y-5">
            <p className="max-w-[60ch] text-[14px] leading-6">
              Hi, I&apos;m {first}&apos;s AI Twin. Ask me about my projects, my
              skills or working together.{" "}
              <span className="text-muted-foreground">
                I&apos;m an AI, so I can get things wrong. Please don&apos;t
                share anything private here.
              </span>
            </p>
            <ul className="border border-rule">
              {STARTERS.map((question) => (
                <li key={question} className="border-b border-rule last:border-b-0">
                  <button
                    type="button"
                    onClick={() => void send(question)}
                    className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-2 text-left text-[14px] hover:bg-tile"
                  >
                    {question}
                    <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {refusedAfter(undefined)}
        {messages.map((message) => (
          <div key={message.id} className="space-y-5">
            {message.role === "user" ? (
              <Bubble by="you">{textOf(message)}</Bubble>
            ) : (
              <div className="space-y-3">
                {message.parts.map((part, index) => {
                  if (part.type === "text" && part.text.trim()) {
                    return (
                      <Reply key={part.id ?? index} text={part.text} site={site} onGo={onGo} />
                    );
                  }
                  if (part.type === "tool" && part.state === "completed") {
                    return (
                      <Action
                        key={part.callId}
                        tool={part.name}
                        output={part.output}
                        site={site}
                        onGo={onGo}
                      />
                    );
                  }
                  return null;
                })}
              </div>
            )}
            {refusedAfter(message.id)}
          </div>
        ))}
        {unanswered && <Bubble by="you">{unanswered}</Bubble>}

        {waiting && (
          <p role="status" className="text-[13px] text-muted-foreground">
            {stopping ? "Stopping…" : "Thinking…"}
          </p>
        )}
        {agent.status === "resuming" && (
          <p role="status" className="text-[13px] text-muted-foreground">
            Opening your last chat…
          </p>
        )}

        {stopped && <p className="text-[13px] text-muted-foreground">Stopped.</p>}

        {problem && !busy && !empty && (
          <div role="alert" className="space-y-3 border border-foreground p-3.5">
            <p className="text-[14px] leading-6">{PROBLEMS[problem]}</p>
            <div className="flex flex-wrap gap-2">
              {lastQuestion && (
                <button
                  type="button"
                  onClick={() => void send(lastQuestion)}
                  className="twin-button"
                >
                  {problem === "ended" ? "Ask again in a new chat" : "Try again"}
                </button>
              )}
              <button type="button" onClick={() => onGo("/#contact")} className="twin-button">
                Go to the contact form
              </button>
            </div>
          </div>
        )}
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          void send(input);
        }}
        className="flex shrink-0 items-end border-t border-rule focus-within:border-foreground"
      >
        <label htmlFor="twin-message" className="sr-only">
          Your message
        </label>
        <textarea
          id="twin-message"
          ref={inputRef}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
            event.preventDefault();
            void send(input);
          }}
          placeholder="Ask about my work"
          rows={1}
          maxLength={MAX_MESSAGE_LENGTH}
          enterKeyHint="send"
          className="field-sizing-content max-h-32 min-h-14 flex-1 resize-none bg-transparent px-4 py-4 text-[16px] leading-6 placeholder:text-muted-foreground focus:outline-none sm:text-[14px]"
        />
        {busy ? (
          <button
            type="button"
            onClick={() => void stop()}
            disabled={stopping}
            aria-label="Stop the reply"
            className="m-1.5 inline-flex size-11 cursor-pointer items-center justify-center border border-foreground disabled:opacity-40"
          >
            <Square className="size-3.5 fill-current" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={!input.trim() || agent.status !== "idle"}
            aria-label="Send"
            className="m-1.5 inline-flex size-11 cursor-pointer items-center justify-center bg-primary text-primary-foreground hover:bg-primary/85 disabled:opacity-40"
          >
            <ArrowUp className="size-4" aria-hidden="true" />
          </button>
        )}
      </form>
    </div>
  );
}
