"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ShinzoIconMark } from "@/components/brand/ShinzoLogo";

export function RevealBlock({
  children,
  delay = 0,
  className = "",
  y = 14,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  y?: number;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      initial={reduced ? undefined : { opacity: 1, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function ShinzoLoadingPulse({
  label = "Loading SHINZO...",
}: {
  label?: string;
}) {
  const reduced = useReducedMotion();
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-4">
      <motion.div
        animate={
          reduced
            ? undefined
            : {
                scale: [1, 1.08, 1],
                filter: [
                  "drop-shadow(0 0 12px rgba(29,50,71,0.5))",
                  "drop-shadow(0 0 28px rgba(14,165,233,0.6))",
                  "drop-shadow(0 0 12px rgba(29,50,71,0.5))",
                ],
              }
        }
        transition={{ repeat: Infinity, duration: 1.8, ease: "easeInOut" }}
      >
        <ShinzoIconMark size={52} />
      </motion.div>
      <p className="text-sm tracking-[0.2em] uppercase text-[#64748B] font-medium">
        {label}
      </p>
    </div>
  );
}
