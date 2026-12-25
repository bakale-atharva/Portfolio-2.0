"use client";

import { useMutation, usePaginatedQuery, useQuery } from "convex/react";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";
import { Button, SectionCard } from "../ui";

const PAGE_SIZE = 20;

type Alert = NonNullable<Doc<"contactMessages">["alerts"]>[number];

const CHANNEL_NAMES: Record<Alert["channel"], string> = {
  email: "Email",
  telegram: "Telegram",
  discord: "Discord",
};

function alertsNote(channels: Alert["channel"][] | undefined) {
  if (!channels) return "";
  if (channels.length === 0) return "No alerts are set up, so check here.";
  const names = channels.map((channel) => CHANNEL_NAMES[channel]);
  return `You also get an alert on ${new Intl.ListFormat("en").format(names)}.`;
}

/** Nothing to say about an alert that arrived. */
function alertProblem({ channel, status, error }: Alert) {
  const name = CHANNEL_NAMES[channel];
  if (status === "failed") return `${name} alert failed. ${error ?? ""}`;
  if (status === "limited") {
    return `${name} alert skipped: 10 were already sent that hour.`;
  }
  if (status === "sending") return `${name} alert is being sent.`;
  return null;
}

export function MessagesSection() {
  const { results, status, loadMore } = usePaginatedQuery(
    api.messages.list,
    {},
    { initialNumItems: PAGE_SIZE },
  );

  const channels = useQuery(api.alerts.listOn);

  return (
    <SectionCard
      title="Contact messages"
      description={`Sent from the contact form, newest first. ${alertsNote(channels)}`}
    >
      {status === "LoadingFirstPage" ? (
        <p role="status" className="text-[13px] text-muted-foreground">
          Loading messages…
        </p>
      ) : results.length === 0 ? (
        <p className="text-[13px] text-muted-foreground">No messages yet.</p>
      ) : (
        <ul className="border border-rule divide-y divide-border">
          {results.map((message) => (
            <MessageRow key={message._id} message={message} />
          ))}
        </ul>
      )}
      {(status === "CanLoadMore" || status === "LoadingMore") && (
        <Button
          type="button"
          disabled={status === "LoadingMore"}
          onClick={() => loadMore(PAGE_SIZE)}
        >
          {status === "LoadingMore" ? "Loading…" : "Load older"}
        </Button>
      )}
    </SectionCard>
  );
}

function MessageRow({ message }: { message: Doc<"contactMessages"> }) {
  const setRead = useMutation(api.messages.setRead);
  const remove = useMutation(api.messages.remove);
  const [confirming, setConfirming] = useState(false);
  const [failed, setFailed] = useState(false);

  const attempt = async (change: Promise<unknown>) => {
    setFailed(false);
    try {
      await change;
    } catch {
      setFailed(true);
    }
  };

  return (
    <li className="space-y-3 p-3.5">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2 text-[13.5px] font-medium">
            <span className="break-words min-w-0">{message.name}</span>
            {!message.read && (
              <span className="inverted data inline-flex h-5 items-center px-1.5 text-[11px]">
                NEW
              </span>
            )}
          </div>
          <a
            href={`mailto:${message.email}`}
            className="data text-[12px] text-muted-foreground underline break-all hover:text-foreground"
          >
            {message.email}
          </a>
        </div>
        <time
          dateTime={new Date(message._creationTime).toISOString()}
          className="data text-[11px] text-muted-foreground"
        >
          {new Date(message._creationTime).toLocaleString()}
        </time>
      </div>

      {message.service && (
        <p className="text-[13px] text-muted-foreground">
          About{" "}
          <span className="text-foreground">{message.service}</span>
        </p>
      )}

      <p className="whitespace-pre-wrap break-words text-[14px] leading-6">
        {message.message}
      </p>

      {message.alerts?.map((alert) => {
        const problem = alertProblem(alert);
        return (
          problem && (
            <p key={alert.channel} className="text-[12.5px] text-muted-foreground">
              {problem}
            </p>
          )
        );
      })}

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          onClick={() =>
            attempt(setRead({ id: message._id, read: !message.read }))
          }
        >
          {message.read ? "Mark unread" : "Mark read"}
        </Button>
        {confirming ? (
          <>
            <Button
              type="button"
              variant="danger"
              onClick={() => attempt(remove({ id: message._id }))}
            >
              Delete for good
            </Button>
            <Button type="button" onClick={() => setConfirming(false)}>
              Keep
            </Button>
          </>
        ) : (
          <Button type="button" onClick={() => setConfirming(true)}>
            <Trash2 className="size-3.5" aria-hidden="true" />
            Delete
          </Button>
        )}
        {failed && (
          <span role="alert" className="text-[12.5px] text-destructive">
            Couldn&apos;t save that. Try again.
          </span>
        )}
      </div>
    </li>
  );
}
