import { useLayoutEffect } from "react";
import { initScrollEffects } from "@/lib/scrollEffects";

export function useScrollEffects() {
  useLayoutEffect(() => initScrollEffects(), []);
}