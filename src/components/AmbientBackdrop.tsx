"use client";

import { motion } from "framer-motion";

export function AmbientBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      {/* Top-left signature Dolly rose bloom */}
      <motion.div
        animate={{
          x: [0, 24, -12, 0],
          y: [0, -18, 16, 0],
          scale: [1, 1.07, 0.96, 1],
        }}
        transition={{
          duration: 18,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="absolute -top-32 -left-24 h-[420px] w-[420px] rounded-full opacity-35 blur-[120px] sm:h-[560px] sm:w-[560px]"
        style={{
          background:
            "radial-gradient(circle, rgba(255, 46, 136, 0.42) 0%, rgba(255, 77, 148, 0.14) 50%, transparent 74%)",
        }}
      />

      {/* Mid-right soft blush ambient orb */}
      <motion.div
        animate={{
          x: [0, -28, 14, 0],
          y: [0, 24, -18, 0],
          scale: [1, 0.94, 1.06, 1],
        }}
        transition={{
          duration: 22,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="absolute top-[30%] -right-32 h-[380px] w-[380px] rounded-full opacity-25 blur-[130px] sm:h-[520px] sm:w-[520px]"
        style={{
          background:
            "radial-gradient(circle, rgba(255, 182, 217, 0.36) 0%, rgba(255, 77, 148, 0.12) 48%, transparent 72%)",
        }}
      />

      {/* Bottom warm magenta glow */}
      <motion.div
        animate={{
          x: [0, 18, -22, 0],
          y: [0, -16, 14, 0],
        }}
        transition={{
          duration: 26,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="absolute -bottom-40 left-1/3 h-[360px] w-[480px] -translate-x-1/2 rounded-full opacity-25 blur-[140px]"
        style={{
          background:
            "radial-gradient(circle, rgba(255, 46, 136, 0.32) 0%, rgba(255, 182, 217, 0.08) 55%, transparent 75%)",
        }}
      />

      {/* Fine editorial grain overlay */}
      <div className="dolly-grain absolute inset-0 opacity-70" />
    </div>
  );
}
