"use client";

import React from "react";
import { motion, useReducedMotion } from "motion/react";
import { DURATION, EASE_OUT_EXPO } from "@/lib/motion";

interface RevealMotionProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  yOffset?: number;
}

export function RevealMotion({
  children,
  className = "",
  delay = 0,
  yOffset = 4,
}: RevealMotionProps) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0.85, y: yOffset }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{
        duration: DURATION.enter / 1000,
        delay,
        ease: EASE_OUT_EXPO,
      }}
    >
      {children}
    </motion.div>
  );
}
