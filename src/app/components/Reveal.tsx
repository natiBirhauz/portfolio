"use client";

import { useScrollReveal } from "../hooks/useScrollReveal";

type Direction = "left" | "right" | "up" | "down" | "fade";

interface RevealProps {
  children: React.ReactNode;
  direction?: Direction;
  delay?: number;
  className?: string;
}

const translateMap: Record<Direction, string> = {
  left: "-translate-x-10",
  right: "translate-x-10",
  up: "translate-y-10",
  down: "-translate-y-10",
  fade: "",
};

const delayMap: Record<number, string> = {
  0: "delay-0",
  75: "delay-75",
  100: "delay-100",
  150: "delay-150",
  200: "delay-200",
  300: "delay-300",
  400: "delay-[400ms]",
  450: "delay-[450ms]",
  500: "delay-500",
};

export default function Reveal({
  children,
  direction = "up",
  delay = 0,
  className = "",
}: RevealProps) {
  const { ref, visible } = useScrollReveal<HTMLDivElement>({ threshold: 0.08, once: true });
  const translate = translateMap[direction];
  const delayClass = delayMap[delay] ?? "delay-0";

  return (
    <div
      ref={ref}
      className={`transition-all duration-600 ease-out ${delayClass} ${
        visible ? "opacity-100 translate-x-0 translate-y-0" : `opacity-0 ${translate}`
      } ${className}`}
    >
      {children}
    </div>
  );
}
