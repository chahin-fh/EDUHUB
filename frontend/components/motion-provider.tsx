"use client";

import { MotionConfig } from "framer-motion";
import type { ReactNode } from "react";

// Désactive les déplacements si le système demande de réduire les animations
export default function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
