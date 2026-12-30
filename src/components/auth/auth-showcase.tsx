"use client";

import { AnimatePresence, motion } from "framer-motion";
import { UserPlus } from "lucide-react";
import Image from "next/image";
import logoMark from "@/assets/logo-mark.png";
import { EASE, SWAP, type AuthMode } from "./auth-ui";

const RINGS = [250, 370, 500, 640];
const DOTS = [
  { ring: 370, angle: -45, size: 10 },
  { ring: 250, angle: 190, size: 8 },
  { ring: 500, angle: -10, size: 7 },
  { ring: 500, angle: -135, size: 6 },
];

const TAGLINE: Record<AuthMode, string> = {
  login: "Clarity and confidence in every decision.",
  register: "Start your journey with us today.",
};

/** Simple branded artwork shown beside the login and signup forms. */
export function AuthShowcase({ mode }: { mode: AuthMode }) {
  const signup = mode === "register";

  return (
    <div aria-hidden className="relative flex h-full flex-col items-center justify-center overflow-hidden rounded-[22px] bg-[#120e2b] px-10 text-center">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,#4c2a9e_0%,#24165a_38%,#120e2b_72%)]" />
      <motion.div
        className="absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,#4338ca_0%,#221c66_38%,#110f2e_72%)]"
        initial={false}
        animate={{ opacity: signup ? 1 : 0 }}
        transition={SWAP}
      />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_100%_100%,rgba(79,70,229,0.45),transparent_55%),radial-gradient(ellipse_at_0%_0%,rgba(139,92,246,0.3),transparent_50%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.14)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(circle_at_50%_45%,black,transparent_70%)]" />
      <svg viewBox="0 0 600 160" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-40 w-full">
        <path d="M0 70 C120 10 220 30 320 80 S500 130 600 40 V160 H0Z" fill="#8b5cf6" opacity="0.14" />
        <path d="M0 120 C140 70 260 150 380 120 S540 80 600 100 V160 H0Z" fill="#6366f1" opacity="0.18" />
      </svg>

      <div className="relative">
        <div className="absolute -inset-[300px] [mask-image:linear-gradient(to_bottom,black_55%,transparent_64%)]">
          {RINGS.map((d, i) => (
            <span
              key={d}
              style={{ width: d, height: d, opacity: 0.9 - i * 0.2 }}
              className={`absolute left-1/2 top-1/2 -translate-1/2 rounded-full border border-violet-300/40 ${i === 1 ? "border-dashed" : ""}`}
            />
          ))}
          {DOTS.map(({ ring, angle, size }) => (
            <motion.span
              key={angle}
              style={{ width: size, height: size, x: ring / 2 }}
              initial={false}
              animate={{ rotate: signup ? angle - 30 : angle }}
              transformTemplate={({ x, rotate }) => `rotate(${rotate}) translateX(${x})`}
              transition={{ duration: 1.1, ease: EASE }}
              className="absolute left-1/2 top-1/2 -translate-1/2 rounded-full bg-violet-200"
            />
          ))}
        </div>
        <div className="relative grid size-36 place-items-center rounded-[36px] border border-white/20 bg-gradient-to-br from-white to-violet-200 shadow-[0_24px_60px_-12px_rgba(10,6,30,0.8),inset_0_1px_0_rgba(255,255,255,0.25)]">
          <Image src={logoMark} alt="" width={100} height={100} loading="eager" className="size-25" />
        </div>
        <AnimatePresence initial={false}>
          {signup && (
            <motion.span
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1, transition: { type: "spring", stiffness: 300, damping: 18, delay: 0.5 } }}
              exit={{ scale: 0, opacity: 0, transition: { duration: 0.2 } }}
              className="absolute -right-3 -top-3 grid size-11 place-items-center rounded-full border-4 border-[#3a2a94] bg-violet-600 text-white"
            >
              <UserPlus className="size-4" />
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      <p className="relative mt-10 text-4xl font-bold tracking-tight text-white">
        Intra<span className="text-violet-300">Trade</span>
      </p>
      <AnimatePresence mode="wait" initial={false}>
        <motion.p
          key={mode}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0, transition: { duration: 0.4, delay: 0.3, ease: EASE } }}
          exit={{ opacity: 0, y: -8, transition: { duration: 0.2 } }}
          className="relative mt-3 max-w-xs text-sm leading-relaxed text-white/70"
        >
          {TAGLINE[mode]}
        </motion.p>
      </AnimatePresence>
      <div className="pointer-events-none absolute inset-0 rounded-[22px] ring-1 ring-inset ring-white/10" />
    </div>
  );
}
