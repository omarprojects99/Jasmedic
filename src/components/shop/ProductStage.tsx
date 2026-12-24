import { useEffect, useLayoutEffect, useState } from "react";
import type { ReactElement } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";

type Clip = "hero" | "turn" | "open" | "ingredients";
type Variant = "desktop" | "mobile";
type SequenceManifest = Record<Clip, Record<Variant, { count: number; fps: number }>>;

const FRAME_ROOT = "/frames-next";

const joinFrames = {
  heroToTurn: { from: 3, to: 0 },
  turnToOpen: { from: 47, to: 13 },
  openToIngredients: { from: 47, to: 0 },
} as const;

const clipAlignment: Record<Clip, { scale: number; x: number; y: number }> = {
  hero: { scale: 1.14, x: -0.003, y: 0.022 },
  turn: { scale: 1, x: 0, y: 0 },
  open: { scale: 1.03, x: -0.003, y: 0 },
  ingredients: { scale: 1, x: 0, y: 0 },
};

gsap.registerPlugin(ScrollTrigger);

export function ProductStage(): ReactElement {
  const [manifest, setManifest] = useState<SequenceManifest | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [variant, setVariant] = useState<Variant>(
    () => (window.matchMedia("(max-width: 700px)").matches ? "mobile" : "desktop"),
  );
  const prefersReducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 700px)");
    const updateVariant = () => setVariant(mediaQuery.matches ? "mobile" : "desktop");

    mediaQuery.addEventListener("change", updateVariant);
    updateVariant();
    return () => mediaQuery.removeEventListener("change", updateVariant);
  }, []);

  useLayoutEffect(() => {
    let active = true;

    fetch(`${FRAME_ROOT}/manifest.json`)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Frame manifest request failed (${response.status})`);
        }
        return response.json() as Promise<SequenceManifest>;
      })
      .then((data) => {
        if (active) {
          setManifest(data);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadError(error instanceof Error ? error.message : "Frame manifest could not be loaded");
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useLayoutEffect(() => {
    const canvas = document.querySelector<HTMLCanvasElement>(".product-stage__canvas");
    const home = document.querySelector<HTMLElement>(".home-page");
    if (!manifest || !canvas || !home) {
      return;
    }

    const context = canvas.getContext("2d");
    if (!context) {
      setLoadError("Product canvas is not supported by this browser");
      return;
    }

    const stage = canvas.parentElement;
    if (!stage) {
      throw new Error("ProductStage canvas must have a stage wrapper");
    }

    const mobile = variant === "mobile";
    const sequences = new Map<Clip, Promise<HTMLImageElement[]>>();
    const loadedSequences = new Map<Clip, HTMLImageElement[]>();
    let disposed = false;
    let mode: Clip = "hero";
    let ingredientsProgress = 0;
    let currentTurnFrame = 0;
    let heroPlaybackPosition = 0;
    let heroTransitionFrameIndex: number | null = null;
    let renderFrameId = 0;
    let animationFrameId = 0;
    let lastRenderTime = 0;
    let lastAnimationTime = 0;
    let animationStartedAt = performance.now();
    let pendingRenderer: (() => void) | null = null;
    let lastDrawKey = "";
    const joinIndex = (clip: Clip, desktopIndex: number, frames: HTMLImageElement[]) =>
      Math.round((desktopIndex / Math.max(1, manifest[clip].desktop.count - 1)) * (frames.length - 1));

    const renderPendingFrame = (time: number) => {
      renderFrameId = 0;
      if (time - lastRenderTime < 1000 / 30) {
        renderFrameId = requestAnimationFrame(renderPendingFrame);
        return;
      }

      const renderer = pendingRenderer;
      pendingRenderer = null;
      if (renderer) {
        lastRenderTime = time;
        renderer();
      }
    };

    const requestDraw = (key: string, renderer: () => void) => {
      if (key === lastDrawKey) {
        return;
      }

      lastDrawKey = key;
      pendingRenderer = renderer;
      if (!renderFrameId) {
        renderFrameId = requestAnimationFrame(renderPendingFrame);
      }
    };

    const loadSequence = (clip: Clip): Promise<HTMLImageElement[]> => {
      const existing = sequences.get(clip);
      if (existing) {
        return existing;
      }

      const metadata = manifest[clip][variant];
      const sequence = Promise.all(
        Array.from({ length: metadata.count }, (_, index) => {
          const image = new Image();
          const source = `${FRAME_ROOT}/${clip}/${variant}/frame_${String(index + 1).padStart(4, "0")}.webp`;
          image.decoding = "async";
          image.src = source;
          return image.decode().then(
            () => image,
            () => {
              throw new Error(`Frame failed to load or decode: ${source}`);
            },
          );
        }),
      ).then((images) => {
        if (!disposed) {
          loadedSequences.set(clip, images);
          if (clip === "hero" && mode === "hero") {
            animationStartedAt = performance.now();
          }
          if (canvas.width !== images[0].naturalWidth || canvas.height !== images[0].naturalHeight) {
            canvas.width = images[0].naturalWidth;
            canvas.height = images[0].naturalHeight;
          }
          if (mode === clip) {
            if (clip === "ingredients") {
              drawIngredientsOverOpenProduct(0);
            } else if (clip === "turn") {
              drawClip(clip, currentTurnFrame);
            } else {
              drawClip(clip, 0);
            }
          }
          if ((clip === "open" || clip === "ingredients") && (mode === "open" || mode === "ingredients")) {
            updateIngredients(ingredientsProgress);
          }
        }
        return images;
      });

      sequences.set(clip, sequence);
      sequence.catch((error: unknown) => {
        if (!disposed) {
          setLoadError(error instanceof Error ? error.message : `${clip} frames could not be loaded`);
        }
      });
      return sequence;
    };

    const drawLayer = (image: HTMLImageElement, alpha = 1, clip?: Clip) => {
      const alignment = clip ? clipAlignment[clip] : null;
      context.save();
      context.globalAlpha = alpha;
      if (alignment) {
        context.translate(canvas.width * (0.5 + alignment.x), canvas.height * (0.5 + alignment.y));
        context.scale(alignment.scale, alignment.scale);
        context.translate(-canvas.width / 2, -canvas.height / 2);
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      context.restore();
    };

    const drawClip = (clip: Clip, index: number) => {
      const images = loadedSequences.get(clip);
      if (!images?.length) {
        return;
      }
      const frame = Math.max(0, Math.min(index, images.length - 1));
      requestDraw(`${clip}:frame:${frame}`, () => {
        context.clearRect(0, 0, canvas.width, canvas.height);
        drawLayer(images[frame], 1, clip);
      });
    };

    const drawInterpolated = (clip: Clip, position: number) => {
      const images = loadedSequences.get(clip);
      if (!images?.length) {
        return;
      }

      const wrappedPosition = ((position % images.length) + images.length) % images.length;
      const currentIndex = Math.floor(wrappedPosition);
      const nextIndex = (currentIndex + 1) % images.length;
      const blend = wrappedPosition - currentIndex;
      const signature = Math.round(wrappedPosition * 30);
      requestDraw(`${clip}:time:${signature}`, () => {
        context.clearRect(0, 0, canvas.width, canvas.height);
        if (blend < 0.01) {
          drawLayer(images[currentIndex], 1, clip);
          return;
        }
        context.globalCompositeOperation = "lighter";
        drawLayer(images[currentIndex], 1 - blend, clip);
        drawLayer(images[nextIndex], blend, clip);
        context.globalCompositeOperation = "source-over";
      });
    };

    const drawIngredientsOverOpenProduct = (position: number) => {
      const ingredients = loadedSequences.get("ingredients");
      const open = loadedSequences.get("open");
      if (!ingredients?.length || !open?.length) {
        return;
      }

      const wrappedPosition = ((position % ingredients.length) + ingredients.length) % ingredients.length;
      const currentIndex = Math.floor(wrappedPosition);
      const nextIndex = (currentIndex + 1) % ingredients.length;
      const blend = wrappedPosition - currentIndex;
      requestDraw(`ingredients:open-product:${Math.round(wrappedPosition * 30)}`, () => {
        context.clearRect(0, 0, canvas.width, canvas.height);
        if (blend < 0.01) {
          drawLayer(ingredients[currentIndex], 1, "ingredients");
        } else {
          context.globalCompositeOperation = "lighter";
          drawLayer(ingredients[currentIndex], 1 - blend, "ingredients");
          drawLayer(ingredients[nextIndex], blend, "ingredients");
          context.globalCompositeOperation = "source-over";
        }
        context.clearRect(canvas.width * 0.25, canvas.height * 0.04, canvas.width * 0.5, canvas.height * 0.94);
        drawLayer(open[open.length - 1], 1, "open");
      });
    };

    const drawBlend = (
      from: HTMLImageElement,
      to: HTMLImageElement,
      progress: number,
      fromClip: Clip,
      toClip: Clip,
    ) => {
      const blend = Math.max(0, Math.min(1, progress));
      const step = Math.round(blend * 30);
      requestDraw(`blend:${fromClip}:${from.src}:${toClip}:${to.src}:${step}`, () => {
        context.clearRect(0, 0, canvas.width, canvas.height);
        context.globalCompositeOperation = "lighter";
        drawLayer(from, 1 - blend, fromClip);
        drawLayer(to, blend, toClip);
        context.globalCompositeOperation = "source-over";
      });
    };

    const drawIngredientsTransition = (progress: number, ingredientIndex: number) => {
      const ingredients = loadedSequences.get("ingredients");
      const open = loadedSequences.get("open");
      if (!ingredients?.length || !open?.length) {
        return;
      }
      const blend = Math.max(0, Math.min(1, progress));
      const frame = Math.max(0, Math.min(ingredientIndex, ingredients.length - 1));
      requestDraw(`ingredients:transition:${frame}:${Math.round(blend * 30)}`, () => {
        context.clearRect(0, 0, canvas.width, canvas.height);
        drawLayer(open[open.length - 1], 1, "open");
        drawLayer(ingredients[frame], blend, "ingredients");
        context.clearRect(canvas.width * 0.25, canvas.height * 0.04, canvas.width * 0.5, canvas.height * 0.94);
        drawLayer(open[open.length - 1], 1, "open");
      });
    };

    const animateByTime = (time: number) => {
      animationFrameId = 0;
      if (disposed || (mode !== "hero" && mode !== "ingredients")) {
        return;
      }

      if (time - lastAnimationTime >= 1000 / 30) {
        lastAnimationTime = time;
        const frames = loadedSequences.get(mode);
        if (frames?.length) {
          const position = ((time - animationStartedAt) / 1000) * manifest[mode][variant].fps;
          if (mode === "ingredients") {
            drawIngredientsOverOpenProduct(position);
          } else {
            heroPlaybackPosition = position;
            drawInterpolated(mode, position);
          }
        }
      }

      animationFrameId = requestAnimationFrame(animateByTime);
    };

    const setMode = (nextMode: Clip) => {
      if (mode !== nextMode) {
        mode = nextMode;
        animationStartedAt = nextMode === "hero"
          ? performance.now() - (heroPlaybackPosition / manifest.hero[variant].fps) * 1000
          : performance.now();
        pendingRenderer = null;
        lastDrawKey = "";
      }

      if (mode === "hero" || mode === "ingredients") {
        if (!animationFrameId && !prefersReducedMotion) {
          animationFrameId = requestAnimationFrame(animateByTime);
        }
      } else if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = 0;
      }
    };

    const section = (selector: string) => home.querySelector<HTMLElement>(selector);
    const hero = section(".hero-section");
    const ritual = section(".ritual-section");
    const collection = section("#shop");
    const marquee = section("#marquee");
    const ingredientsSection = section("#science");
    const showcase = section("#journal");

    if (!hero || !ritual || !collection || !marquee || !ingredientsSection || !showcase) {
      throw new Error("ProductStage requires Hero, Ritual, Collection, Marquee, Ingredients, and Showcase sections");
    }

    if (prefersReducedMotion) {
      const headerHeight = document.querySelector<HTMLElement>(".site-header")?.getBoundingClientRect().height ?? 88;
      gsap.set(stage, {
        position: "absolute",
        left: mobile ? "50%" : "67%",
        top: `calc(50svh - ${headerHeight / 2}px)`,
        xPercent: -50,
        yPercent: -50,
      });
      void loadSequence("hero").then(() => drawClip("hero", 0));
      return () => {
        disposed = true;
        cancelAnimationFrame(renderFrameId);
        pendingRenderer = null;
        sequences.clear();
        loadedSequences.clear();
      };
    }

    const setStage = (left: string, top: string, scale: number, rotation: number) => {
      gsap.set(stage, {
        position: "fixed",
        left,
        top,
        xPercent: -50,
        yPercent: -50,
        scale,
        rotation,
      });
    };

    const createScrubbedProgress = (
      options: {
        trigger: HTMLElement;
        endTrigger?: HTMLElement;
        start: string;
        end: string;
        onEnter?: () => void;
        onEnterBack?: () => void;
        onLeave?: () => void;
        onLeaveBack?: () => void;
      },
      updateProgress: (progress: number) => void,
    ) => {
      const state = { progress: 0 };
      return gsap.to(state, {
        progress: 1,
        duration: 1,
        ease: "none",
        onUpdate: () => updateProgress(state.progress),
        scrollTrigger: { ...options, scrub: 0.5 },
      });
    };

    const updateHeroToRitual = (progress: number) => {
      if (progress === 0) {
        heroTransitionFrameIndex = null;
        setMode("hero");
      } else {
        if (heroTransitionFrameIndex === null) {
          heroTransitionFrameIndex = Math.floor(heroPlaybackPosition);
        }
        setMode("turn");
      }

      const heroFrames = loadedSequences.get("hero");
      const turnFrames = loadedSequences.get("turn");
      if (!heroFrames?.length || !turnFrames?.length) {
        return;
      }

      if (progress <= 0.1) {
        drawBlend(
          heroFrames[(heroTransitionFrameIndex ?? Math.floor(heroPlaybackPosition)) % heroFrames.length],
          turnFrames[joinIndex("turn", joinFrames.heroToTurn.to, turnFrames)],
          progress / 0.1,
          "hero",
          "turn",
        );
      } else {
        const turnProgress = (progress - 0.1) / 0.9;
        const turnStart = joinIndex("turn", joinFrames.heroToTurn.to, turnFrames);
        const turnEnd = joinIndex("turn", joinFrames.turnToOpen.from, turnFrames);
        currentTurnFrame = Math.round(
          turnStart + turnProgress * (turnEnd - turnStart),
        );
        drawClip("turn", currentTurnFrame);
      }

      const ritualProgress = Math.min(progress / 0.18, 1);
      const collectionProgress = Math.max(0, Math.min((progress - 0.78) / 0.22, 1));
      const stageLeft = mobile ? "50%" : `${67 - ritualProgress * 17 - collectionProgress * 28}%`;
      const stageTop = mobile
        ? `${62 - ritualProgress * 6 - collectionProgress * 22}%`
        : `${52 + ritualProgress * 3 - collectionProgress * 5}%`;
      const rotation = progress < 0.3
        ? Math.min(progress / 0.18, 1) * 4 * (1 - Math.max(0, progress - 0.18) / 0.12)
        : 0;
      setStage(
        stageLeft,
        stageTop,
        1 - ritualProgress * 0.04 - collectionProgress * 0.1,
        rotation,
      );

      if (progress === 0) {
        drawInterpolated("hero", heroPlaybackPosition);
      }
    };

    const updateIngredients = (progress: number) => {
      ingredientsProgress = progress;
      setMode(progress >= 0.55 ? "ingredients" : "open");
      const stageProgress = Math.min(progress / 0.18, 1);
      setStage(
        mobile ? `${56 + stageProgress * 24}%` : "50%",
        mobile ? `${48 - stageProgress * 24}%` : "50%",
        mobile ? 0.9 + stageProgress * 0.1 : 0.9,
        0,
      );
      const openFrames = loadedSequences.get("open");
      const ingredientsFrames = loadedSequences.get("ingredients");
      if (!openFrames?.length || !ingredientsFrames?.length) {
        return;
      }

      if (progress < 0.1) {
        const turnFrames = loadedSequences.get("turn");
        const turnJoinFrame = turnFrames
          ? turnFrames[joinIndex("turn", joinFrames.turnToOpen.from, turnFrames)]
          : openFrames[joinIndex("open", joinFrames.turnToOpen.to, openFrames)];
        const openJoinIndex = joinIndex("open", joinFrames.turnToOpen.to, openFrames);
        drawBlend(
          turnJoinFrame,
          openFrames[openJoinIndex],
          progress / 0.1,
          "turn",
          "open",
        );
      } else if (progress < 0.45) {
        const openProgress = (progress - 0.1) / 0.35;
        const openStart = joinIndex("open", joinFrames.turnToOpen.to, openFrames);
        drawClip(
          "open",
          Math.round(openStart + openProgress * (openFrames.length - 1 - openStart)),
        );
      } else if (progress < 0.55) {
        const ingredientsProgress = (progress - 0.45) / 0.1;
        drawIngredientsTransition(ingredientsProgress, joinFrames.openToIngredients.to);
      }
    };

    let turnPreloadStarted = false;
    const preloadTurn = () => {
      if (turnPreloadStarted) {
        return;
      }
      turnPreloadStarted = true;
      void loadSequence("hero").then(() => {
        if (!disposed) {
          return loadSequence("turn");
        }
        return [];
      });
    };

    const turnPreloadTrigger = ScrollTrigger.create({
      trigger: hero,
      start: "top bottom",
      once: true,
      onEnter: preloadTurn,
    });

    const heroToRitualTween = createScrubbedProgress({
      trigger: hero,
      endTrigger: collection,
      start: "top top",
      end: "top top",
      onEnter: preloadTurn,
      onEnterBack: preloadTurn,
    }, updateHeroToRitual);

    const holdClosedProduct = (
      element: HTMLElement,
      leftFrom: number,
      leftTo: number,
      topFrom: number,
      topTo: number,
      mobileTopFrom: number,
      mobileTopTo: number,
      scaleFrom: number,
      scaleTo: number,
    ) =>
      createScrubbedProgress({
        trigger: element,
        start: "top top",
        end: "bottom top",
        onEnter: () => {
          preloadTurn();
        },
        onEnterBack: () => {
          preloadTurn();
        },
      }, (progress) => {
          setMode("turn");
          const frames = loadedSequences.get("turn");
          currentTurnFrame = frames
            ? joinIndex("turn", joinFrames.turnToOpen.from, frames)
            : joinFrames.turnToOpen.from;
          if (frames?.length) {
            drawClip("turn", currentTurnFrame);
          }
          setStage(
            mobile ? "50%" : `${leftFrom + (leftTo - leftFrom) * progress}%`,
            `${mobile
              ? mobileTopFrom + (mobileTopTo - mobileTopFrom) * progress
              : topFrom + (topTo - topFrom) * progress}%`,
            scaleFrom + (scaleTo - scaleFrom) * progress,
            0,
          );
      });

    const collectionTrigger = holdClosedProduct(collection, 22, 22, 50, 46, 34, 34, 0.86, 0.72);
    const marqueeTrigger = holdClosedProduct(marquee, 22, 50, 46, 50, 34, 48, 0.72, 0.9);
    const preloadIngredientsTrigger = ScrollTrigger.create({
      trigger: marquee,
      start: "top bottom",
      once: true,
      onEnter: () => {
        void loadSequence("open");
        void loadSequence("ingredients");
      },
    });
    const hideStageForShowcaseTrigger = ScrollTrigger.create({
      trigger: showcase,
      start: "top bottom",
      onEnter: () => gsap.to(stage, { autoAlpha: 0, duration: 0.2, overwrite: true }),
      onEnterBack: () => gsap.set(stage, { autoAlpha: 1 }),
    });

    const ingredientsTween = createScrubbedProgress({
      trigger: ingredientsSection,
      start: "top top",
      end: "bottom top",
      onEnter: () => {
        gsap.set(stage, { autoAlpha: 1 });
        void loadSequence("open");
        void loadSequence("ingredients");
      },
      onEnterBack: () => {
        gsap.set(stage, { autoAlpha: 1 });
        void loadSequence("open");
        void loadSequence("ingredients");
      },
      onLeave: () => {
        setMode("turn");
        gsap.to(stage, { autoAlpha: 0, duration: 0.2, overwrite: true });
      },
      onLeaveBack: () => {
        gsap.set(stage, { autoAlpha: 1 });
      },
    }, updateIngredients);

    setMode("hero");
    setStage(mobile ? "50%" : "67%", mobile ? "62%" : "52%", 1, 0);
    void loadSequence("hero").then(() => setMode("hero"));
    return () => {
      disposed = true;
      cancelAnimationFrame(renderFrameId);
      cancelAnimationFrame(animationFrameId);
      pendingRenderer = null;
      gsap.killTweensOf(stage);
      turnPreloadTrigger.kill();
      heroToRitualTween.scrollTrigger?.kill();
      heroToRitualTween.kill();
      preloadIngredientsTrigger.kill();
      hideStageForShowcaseTrigger.kill();
      collectionTrigger.scrollTrigger?.kill();
      collectionTrigger.kill();
      marqueeTrigger.scrollTrigger?.kill();
      marqueeTrigger.kill();
      ingredientsTween.scrollTrigger?.kill();
      ingredientsTween.kill();
      sequences.clear();
      loadedSequences.clear();
    };
  }, [manifest, prefersReducedMotion, variant]);

  return (
    <>
      <div className="product-stage" aria-hidden="true">
        <canvas className="product-stage__canvas" />
      </div>
      {loadError ? <p className="product-stage__error" role="alert">{loadError}</p> : null}
    </>
  );
}
