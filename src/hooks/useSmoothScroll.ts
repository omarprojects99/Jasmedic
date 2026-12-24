import { useEffect } from "react";
import { createSmoothScroll } from "../lib/smoothScroll";

export function useSmoothScroll(): void {
  useEffect(() => createSmoothScroll(), []);
}
