export interface Treatment {
  slug: string;
  name: string;
  line: string;
  minutes: number;
  recoveryMin: number;
  recoveryMax: number;
  priceUsd: number;
  happens: string;
  afterwards: string;
  scene: number;
  giantLines: readonly [string, string];
}

export const TREATMENTS: readonly Treatment[] = [
  {
    slug: "led-light",
    name: "LED light",
    line: "Twenty minutes under a light. That's all of it.",
    minutes: 20,
    recoveryMin: 0,
    recoveryMax: 0,
    priceUsd: 90,
    happens:
      "We clean your skin and cover your eyes. You lie still under red or blue light.",
    afterwards: "Carry on with your day.",
    scene: 0,
    giantLines: ["LED", "light"],
  },
  {
    slug: "dermaplaning",
    name: "Dermaplaning",
    line: "A blade, a steady hand and smoother skin.",
    minutes: 30,
    recoveryMin: 0,
    recoveryMax: 0,
    priceUsd: 140,
    happens:
      "We move a small sterile blade across your face to lift dead skin and fine hair.",
    afterwards: "You may look slightly pink for a few hours. Wear sunscreen.",
    scene: 1,
    giantLines: ["Derma-", "planing"],
  },
  {
    slug: "light-pulse-facial",
    name: "Light pulse facial (IPL)",
    line: "Short flashes of light for uneven colour.",
    minutes: 30,
    recoveryMin: 1,
    recoveryMax: 2,
    priceUsd: 320,
    happens:
      "You wear dark glasses. Each flash can feel like a quick snap on the skin.",
    afterwards:
      "It can feel like sunburn for a few hours and look red for a day or two.",
    scene: 2,
    giantLines: ["Light pulse", "facial"],
  },
  {
    slug: "gentle-laser",
    name: "Gentle laser",
    line: "Laser, without the week off.",
    minutes: 45,
    recoveryMin: 0,
    recoveryMax: 1,
    priceUsd: 380,
    happens:
      "The laser warms the deeper skin and leaves the surface whole.",
    afterwards:
      "You may be swollen or pink for a few hours. Wear sunscreen.",
    scene: 3,
    giantLines: ["Gentle", "laser"],
  },
  {
    slug: "light-peel",
    name: "Light peel",
    line: "Takes off a little, so new skin can come through.",
    minutes: 40,
    recoveryMin: 1,
    recoveryMax: 7,
    priceUsd: 180,
    happens:
      "We brush on a mild acid, wait, then take it off. It can sting for a few minutes.",
    afterwards:
      "Expect dry, red skin for one to seven days. Don't pick at it.",
    scene: 4,
    giantLines: ["Light", "peel"],
  },
  {
    slug: "fractional-laser",
    name: "Fractional laser",
    line: "The longest visit, and the longest rest.",
    minutes: 90,
    recoveryMin: 3,
    recoveryMax: 7,
    priceUsd: 1200,
    happens:
      "We numb your skin first. The laser then treats it in tiny columns, leaving skin between them untouched.",
    afterwards: "Plan for three to seven quiet days. Stay out of the sun.",
    scene: 5,
    giantLines: ["Fractional", "laser"],
  },
] as const;

export function getTreatmentBySlug(slug: string): Treatment | undefined {
  return TREATMENTS.find((t) => t.slug === slug);
}

export function formatTime(treatment: Treatment): string {
  const { minutes, recoveryMin, recoveryMax } = treatment;
  if (recoveryMax === 0) {
    return `${minutes} minutes. No recovery time.`;
  }
  if (recoveryMin === 0 && recoveryMax === 1) {
    return `${minutes} minutes. Up to 1 day to recover.`;
  }
  if (recoveryMin === 0) {
    return `${minutes} minutes. Up to ${recoveryMax} days to recover.`;
  }
  return `${minutes} minutes. ${recoveryMin} to ${recoveryMax} days to recover.`;
}

export function formatPrice(priceUsd: number): string {
  return `$${priceUsd.toLocaleString("en-US")}`;
}
