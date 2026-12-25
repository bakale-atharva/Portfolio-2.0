"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { DURATION, prefersReducedMotion } from "@/lib/motion";

const GLYPHS = "|‖▌▐│┃01/";
const scramble = (length: number) =>
  Array.from(
    { length },
    () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
  ).join("");

interface Word {
  text: string;
  cover: HTMLElement;
}

/** A cover over each word, exactly where the browser put it. */
function coverWords(source: HTMLElement, layer: HTMLElement): Word[] {
  const origin = layer.getBoundingClientRect();
  const words: Word[] = [];
  const texts = document.createTreeWalker(source, NodeFilter.SHOW_TEXT);
  while (texts.nextNode()) {
    const node = texts.currentNode as Text;
    for (const { 0: text, index } of node.data.matchAll(/\S+/g)) {
      const range = document.createRange();
      range.setStart(node, index);
      range.setEnd(node, index + text.length);
      const box = range.getBoundingClientRect();
      const cover = document.createElement("span");
      cover.style.cssText = `position:absolute;overflow:hidden;white-space:pre;left:${box.left - origin.left}px;top:${box.top - origin.top}px;width:${box.width}px;height:${box.height}px;line-height:${box.height}px`;
      words.push({ text, cover });
    }
  }
  return words;
}

/**
 * Shows a title as barcode marks that settle into its letters, once, as it
 * scrolls in. The real text never changes: marks are drawn over it and thrown
 * away, so nothing moves and screen readers and search never see them.
 */
export function Decode({ children }: { children: ReactNode }) {
  const sourceRef = useRef<HTMLSpanElement>(null);
  const layerRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const source = sourceRef.current;
    const layer = layerRef.current;
    if (!source || !layer || prefersReducedMotion()) return;
    let frame = 0;

    const finish = () => {
      cancelAnimationFrame(frame);
      layer.replaceChildren();
      source.style.color = "";
      window.removeEventListener("resize", finish);
    };

    const play = () => {
      const words = coverWords(source, layer);
      const letters = words.reduce((sum, { text }) => sum + text.length, 0);
      const start = performance.now();
      let drawn = -1;
      const draw = (now: number) => {
        const progress = (now - start) / DURATION.signature;
        if (progress >= 1) return finish();
        frame = requestAnimationFrame(draw);
        // Stepped, like a scanner, not a blur of changes on every frame.
        const step = Math.floor(progress * 12);
        if (step === drawn) return;
        drawn = step;
        let settled = Math.floor((step / 12) * letters);
        for (const { text, cover } of words) {
          const shown = Math.min(Math.max(settled, 0), text.length);
          cover.textContent =
            text.slice(0, shown) + scramble(text.length - shown);
          settled -= text.length;
        }
      };
      draw(start);
      layer.replaceChildren(...words.map(({ cover }) => cover));
      source.style.color = "transparent";
      window.addEventListener("resize", finish);
    };

    // Titles already on screen, or passed on the way down, are left alone.
    let first = true;
    const observer = new IntersectionObserver(
      ([entry]) => {
        const above = entry.boundingClientRect.top < 0;
        if (entry.isIntersecting || above) observer.disconnect();
        if (entry.isIntersecting && !first) play();
        first = false;
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    observer.observe(source);
    return () => {
      observer.disconnect();
      finish();
    };
  }, []);

  return (
    <span className="relative block">
      <span ref={sourceRef}>{children}</span>
      <span
        ref={layerRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 select-none"
      />
    </span>
  );
}
