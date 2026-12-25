"use client";

import { Bot } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ComponentType } from "react";
import type { TwinChatProps } from "@/components/portfolio/TwinChat";
import { askAbout, type Enquiry } from "@/lib/enquiry";
import { markPlace, returnToPlace } from "@/lib/keepPlace";
import { OPEN_TWIN_EVENT, openTwinDrawer } from "@/lib/openTwin";
import type { TwinSite } from "@/lib/twinActions";

const HISTORY_FLAG = "twinOpen";
const isOpenEntry = (state: unknown) =>
  Boolean((state as Record<string, unknown> | null)?.[HISTORY_FLAG]);

/**
 * The Twin: a button and a sheet. The chat code is only downloaded when a
 * visitor opens it, and then stays, so closing the sheet keeps the chat.
 */
export function TwinSheet({ name, site }: { name: string; site: TwinSite }) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  /** Where to go once the sheet has closed. */
  const nextRef = useRef<string | null>(null);
  const [open, setOpen] = useState(false);
  const [Chat, setChat] = useState<ComponentType<TwinChatProps> | null>(null);
  const [broken, setBroken] = useState(false);

  // Opening adds a history entry, so Back closes the sheet.
  useEffect(() => {
    const onOpen = () => {
      if (isOpenEntry(window.history.state)) return;
      markPlace();
      window.history.pushState(
        { ...window.history.state, [HISTORY_FLAG]: true },
        "",
      );
      setOpen(true);
    };
    const onPopState = (event: PopStateEvent) => {
      const stillOpen = isOpenEntry(event.state);
      // Unless the chat is sending them to another section.
      if (dialogRef.current?.open && !stillOpen && !nextRef.current) {
        returnToPlace();
      }
      setOpen(stillOpen);
    };

    // A reload starts with the sheet closed, so drop the old marker.
    if (isOpenEntry(window.history.state)) {
      window.history.replaceState(
        { ...window.history.state, [HISTORY_FLAG]: false },
        "",
      );
    }
    window.addEventListener(OPEN_TWIN_EVENT, onOpen);
    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener(OPEN_TWIN_EVENT, onOpen);
      window.removeEventListener("popstate", onPopState);
    };
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) dialog.showModal();
      return;
    }
    if (dialog.open) dialog.close();
    const hash = nextRef.current;
    nextRef.current = null;
    if (!hash) return;
    // After the browser has put the page back where it was.
    const timer = setTimeout(() => {
      window.location.hash = hash;
      document.getElementById(hash.slice(1))?.scrollIntoView();
    }, 50);
    return () => clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open || Chat || broken) return;
    let stale = false;
    import("@/components/portfolio/TwinChat").then(
      (module) => !stale && setChat(() => module.TwinChat),
      () => !stale && setBroken(true),
    );
    return () => {
      stale = true;
    };
  }, [open, Chat, broken]);

  const close = () => {
    if (isOpenEntry(window.history.state)) window.history.back();
    else setOpen(false);
  };

  /** Leaves the chat for a place on the site. */
  const go = (href: string, enquiry?: Enquiry) => {
    if (enquiry) askAbout(enquiry);
    if (href.startsWith("/#")) {
      nextRef.current = href.slice(1);
      close();
    } else {
      // Takes the sheet's own history entry, so Back returns to the page.
      router.replace(href);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={openTwinDrawer}
        className="twin-trigger fixed right-5 bottom-[calc(12px+env(safe-area-inset-bottom))] z-40 inline-flex h-11 cursor-pointer items-center gap-2 border border-foreground bg-background px-3.5 text-[13px] font-medium text-foreground transition-colors hover:bg-primary hover:text-primary-foreground sm:bottom-5"
      >
        <Bot className="size-4" aria-hidden="true" />
        Ask my AI Twin
      </button>

      <dialog
        ref={dialogRef}
        aria-label={`${name}'s AI Twin`}
        data-lenis-prevent
        className="twin-sheet"
        onCancel={(event) => {
          event.preventDefault();
          close();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
      >
        {Chat ? (
          <Chat name={name} site={site} open={open} onClose={close} onGo={go} />
        ) : (
          <div className="flex h-full flex-col items-start gap-4 p-5">
            <p role="status" className="text-[14px]">
              {broken ? "The chat didn't load." : "Loading…"}
            </p>
            <div className="flex gap-2">
              {broken && (
                <button type="button" onClick={() => setBroken(false)} className="twin-button">
                  Try again
                </button>
              )}
              <button type="button" onClick={close} className="twin-button">
                Close
              </button>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
