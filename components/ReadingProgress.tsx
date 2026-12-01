"use client";

import { motion, useScroll, useSpring } from "framer-motion";

/** Thin gradient reading-progress bar fixed under the header. */
export function ReadingProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 28,
    restDelta: 0.001,
  });
  return (
    <motion.div
      style={{ scaleX }}
      className="fixed inset-x-0 top-16 z-50 h-[2.5px] origin-left bg-gradient-to-r from-emerald-400 via-emerald-300 to-teal-400"
    />
  );
}
