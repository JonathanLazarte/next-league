"use client";

import { animate, motion, useMotionValue, useTransform } from "framer-motion";
import { useEffect } from "react";

export default function CountUp({ value, className }: { value: number; className?: string }) {
  const motionValue = useMotionValue(0);
  const rounded = useTransform(motionValue, (latest) => Math.round(latest));

  useEffect(() => {
    const controls = animate(motionValue, value, { duration: 1, ease: "easeOut" });
    return () => controls.stop();
  }, [motionValue, value]);

  return (
    <motion.div className={className} style={{ fontVariantNumeric: "tabular-nums" }}>
      {rounded}
    </motion.div>
  );
}
