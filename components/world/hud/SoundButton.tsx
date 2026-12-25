"use client";

import { Volume2, VolumeX } from "lucide-react";
import { useEffect, useState } from "react";
import { startSound } from "@/lib/world/sound";
import { sim } from "@/lib/world/sim";

type Sound = ReturnType<typeof startSound>;

/**
 * Off until pressed, and off again each time the visitor comes back. Leaving
 * the city unmounts this, which stops the sound.
 */
export function SoundButton({ className }: { className: string }) {
  const [sound, setSound] = useState<Sound | null>(null);

  useEffect(() => {
    if (!sound) return;
    let frame = 0;
    const follow = () => {
      sound.update(sim);
      frame = requestAnimationFrame(follow);
    };
    follow();
    const onVisibility = () => (document.hidden ? sound.pause() : sound.resume());
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", onVisibility);
      sound.stop();
    };
  }, [sound]);

  const toggle = () => {
    if (sound) return setSound(null);
    try {
      setSound(startSound());
    } catch {
      // No sound on this device. The city works the same without it.
    }
  };
  const Icon = sound ? Volume2 : VolumeX;

  return (
    <button
      type="button"
      className={className}
      aria-pressed={sound !== null}
      aria-label="Sound"
      onClick={toggle}
    >
      <Icon className="size-4" aria-hidden="true" />
    </button>
  );
}
