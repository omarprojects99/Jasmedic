import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);

export function createSmoothScroll(): () => void {
  const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
  let lenis: Lenis | null = null;
  let tickerCallback: ((time: number) => void) | null = null;

  const stop = () => {
    if (!lenis) {
      return;
    }

    if (tickerCallback) {
      gsap.ticker.remove(tickerCallback);
    }
    lenis.off("scroll", ScrollTrigger.update);
    lenis.destroy();
    lenis = null;
    tickerCallback = null;
  };

  const start = () => {
    if (motionPreference.matches || lenis) {
      return;
    }

    lenis = new Lenis({ autoRaf: false });
    lenis.on("scroll", ScrollTrigger.update);
    tickerCallback = (time) => lenis?.raf(time * 1000);
    gsap.ticker.add(tickerCallback);
  };

  const updateMotionPreference = () => {
    if (motionPreference.matches) {
      stop();
    } else {
      start();
    }
  };

  motionPreference.addEventListener("change", updateMotionPreference);
  updateMotionPreference();

  return () => {
    motionPreference.removeEventListener("change", updateMotionPreference);
    stop();
  };
}
