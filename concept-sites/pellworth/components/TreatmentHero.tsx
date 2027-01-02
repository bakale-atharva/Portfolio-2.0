"use client";

import { useCallback, useEffect, useRef } from "react";
import { Bloom } from "@/concept-sites/pellworth/components/Bloom";
import { SIDE } from "@/concept-sites/pellworth/lib/bloom/side";
import { ramp, REST, roomAt } from "@/concept-sites/pellworth/lib/bloom/stage";
import { formatPrice, formatTime, type Treatment } from "@/concept-sites/pellworth/lib/treatments";

export function TreatmentHero({ treatment }: { treatment: Treatment }) {
  const heroRef = useRef<HTMLElement | null>(null);
  const nameRef = useRef<HTMLDivElement | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const isRight = SIDE[treatment.scene] < 0;

  useEffect(() => {
    startTimeRef.current = performance.now();
    const hero = heroRef.current;
    if (!hero) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const probe = document.createElement("canvas");
    const gl = probe.getContext("webgl2") ?? probe.getContext("webgl");
    if (!still && gl) {
      hero.dataset.bloomActive = "true";
    } else {
      delete hero.dataset.bloomActive;
    }

    const fit = () => {
      const n = nameRef.current;
      if (!n) return;
      const w = window.innerWidth;
      const phone = w < 768;
      n.style.setProperty("--fs", "100px");
      const children = Array.from(n.children) as HTMLElement[];
      const m = Math.max(1, ...children.map((e) => e.offsetWidth));
      const fs = Math.min(
        ((w * (phone ? 0.86 : treatment.scene === 1 ? 0.39 : 0.5)) / m) * 100,
        w * (phone ? 0.25 : 0.19),
        window.innerHeight * (phone ? 0.13 : 0.3)
      );
      n.style.setProperty("--fs", `${fs}px`);
    };

    let cancelled = false;
    document.fonts.load("100px Gloock").then(() => {
      if (!cancelled) fit();
    });
    fit();
    window.addEventListener("resize", fit);
    return () => {
      cancelled = true;
      window.removeEventListener("resize", fit);
    };
  }, [treatment.scene]);

  const getTarget = useCallback(() => {
    const now = performance.now();
    const started = startTimeRef.current ?? now;
    const t = Math.min(1, Math.max(0, (now - started) / 2400));
    const eased = 1 - Math.pow(1 - t, 3);
    const introP = 0.1 + eased * (REST[treatment.scene] - 0.1);

    let scrollDelta = 0;
    const heroEl = heroRef.current;
    if (heroEl) {
      const scrolled = Math.max(0, -heroEl.getBoundingClientRect().top);
      const span = Math.max(1, heroEl.offsetHeight);
      scrollDelta = Math.min(1, scrolled / span) * 0.3;
    }

    return treatment.scene + Math.min(0.8, introP + scrollDelta);
  }, [treatment.scene]);

  const onFrame = useCallback(
    (g: number) => {
      const heroEl = heroRef.current;
      if (heroEl) {
        heroEl.style.setProperty("--room", roomAt(g));
        const idx = Math.min(6, Math.max(0, Math.floor(g)));
        const hx = 50 + (window.innerWidth < 768 ? 0 : SIDE[idx] * 18);
        heroEl.style.setProperty("--hx", `${hx}%`);
        const lampAlpha =
          g < 6 ? 0.1 * ramp(-0.7, 0, g) * (1 - ramp(5.9, 6.1, g)) : 0;
        heroEl.style.setProperty(
          "--lamp",
          g < 6 ? `rgba(255,232,210,${lampAlpha})` : "transparent"
        );
      }

      const nm = nameRef.current;
      if (nm) {
        nm.style.visibility = "visible";
        nm.style.opacity = "1";
        const p = g - treatment.scene;
        const d = p - 0.5;
        const far = (x: number) =>
          x * 3 + Math.sign(x) * Math.pow(Math.max(0, Math.abs(x) - 0.3), 2) * 900;
        const [a, b] = nm.children as unknown as [HTMLElement, HTMLElement];
        if (a && b) {
          a.style.transform = `translate3d(${far(d) * -1}vw,0,0)`;
          b.style.transform = `translate3d(${far(d)}vw,0,0)`;
        }
      }
    },
    [treatment.scene]
  );

  const onFail = useCallback(() => {
    const hero = heroRef.current;
    if (hero) {
      delete hero.dataset.bloomActive;
    }
  }, []);

  return (
    <section
      ref={heroRef}
      aria-label={treatment.name}
      className="pw-stage pw-hero w-full"
    >
      <div className="pw-names" aria-hidden="true">
        <div
          ref={nameRef}
          data-right={isRight ? "" : undefined}
          className="pw-giant-name"
        >
          <span>{treatment.giantLines[0]}</span>
          <span>{treatment.giantLines[1]}</span>
        </div>
      </div>

      <div className="pw-bloom-canvas-wrap">
        <Bloom getTarget={getTarget} onFrame={onFrame} onFail={onFail} />
      </div>

      <div
        data-right={isRight ? "" : undefined}
        className="pw-words z-10 pointer-events-none"
      >
        <h1 className="pw-scene-title pw-page-heading m-0">{treatment.name}</h1>
        <p>{treatment.line}</p>
        <p className="font-medium pw-tabular">
          {formatTime(treatment)} {formatPrice(treatment.priceUsd)}
        </p>
      </div>
    </section>
  );
}
