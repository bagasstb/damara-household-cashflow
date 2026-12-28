"use client";

import { useEffect } from "react";
import {
  useAnimate,
  useReducedMotion,
  type DOMKeyframesDefinition,
} from "motion/react";
import type { LucideIcon } from "lucide-react";
import type { CategoryAnimation } from "@/lib/utils/constants";

const PRESETS: Record<CategoryAnimation, DOMKeyframesDefinition> = {
  pop: { scale: [1, 1.25, 0.9, 1] },
  swing: { rotate: [0, -14, 10, -6, 0] },
  sunrise: { y: [3, -2, 0], opacity: [0.4, 1, 1] },
  clink: { rotate: [0, -12, 12, -6, 0] },
  tilt: { rotate: [0, -20, 8, 0] },
  steam: { y: [0, -3, 0, -1.5, 0] },
  wiggle: { x: [0, -2, 2, -1.5, 1.5, 0] },
  drive: { x: [0, 4, -2, 0] },
  bounce: { y: [0, -4, 0, -2, 0] },
  flip: { rotateY: [0, 180, 360] },
  wave: { scale: [1, 1.15, 1], opacity: [1, 0.55, 1] },
  popLid: { y: [0, -3, 0], rotate: [0, -8, 0] },
  hop: { y: [0, -4, 0], scaleY: [1, 0.9, 1] },
  slide: { y: [0, -3, 1, 0] },
  pulse: { scale: [1, 1.3, 0.95, 1.15, 1] },
  takeoff: { x: [0, 6, -6, 0], y: [0, -6, 6, 0], opacity: [1, 0, 0, 1] },
};

interface AnimatedCategoryIconProps {
  icon: LucideIcon;
  animation: CategoryAnimation;
  playKey: number;
  className?: string;
}

export default function AnimatedCategoryIcon({
  icon: Icon,
  animation,
  playKey,
  className = "",
}: AnimatedCategoryIconProps) {
  const [scope, animate] = useAnimate<HTMLSpanElement>();
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!playKey || reduceMotion || !scope.current) return;
    animate(scope.current, PRESETS[animation], {
      duration: 0.6,
      ease: "easeInOut",
    });
  }, [playKey, animation, reduceMotion, animate, scope]);

  return (
    <span
      ref={scope}
      aria-hidden="true"
      className={`inline-flex shrink-0 ${className}`}
      style={{ transformOrigin: "50% 30%" }}
    >
      <Icon className="w-3.5 h-3.5" strokeWidth={2} />
    </span>
  );
}
