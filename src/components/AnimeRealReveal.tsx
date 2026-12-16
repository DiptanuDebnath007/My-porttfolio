"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useMotion } from "@/components/providers/MotionProvider";

type Props = {
  realSrc?: string;
  animeSrc?: string;
  alt?: string;
  /** Spotlight radius in CSS px. */
  radius?: number;
  /** Soft edge width in CSS px. */
  feather?: number;
  /** How long the revealed area takes to heal, in ms. */
  fadeOutDuration?: number;
  /**
   * Alignment of the anime layer over the photo: offsets are fractions of the stage's
   * width/height (so they hold at every screen size), scale is applied about the centre.
   */
  offsetX?: number;
  offsetY?: number;
  scale?: number;
  className?: string;
};

type Status = "loading" | "ready" | "missing";

type TrailPoint = { x: number; y: number; t: number };

/** object-fit: cover geometry for an image inside a w×h box. */
function coverRect(img: HTMLImageElement, w: number, h: number, offsetX = 0, offsetY = 0, scale = 1) {
  const ir = img.naturalWidth / img.naturalHeight;
  const br = w / h;
  let dw: number;
  let dh: number;
  if (ir > br) {
    dh = h;
    dw = h * ir;
  } else {
    dw = w;
    dh = w / ir;
  }
  dw *= scale;
  dh *= scale;
  return { x: (w - dw) / 2 + offsetX, y: (h - dh) / 2 + offsetY, w: dw, h: dh };
}

export function AnimeRealReveal({
  realSrc = "/images/original-photo.webp",
  animeSrc = "/images/anime-portrait.webp",
  alt = "Portrait",
  radius = 100,
  feather = 45,
  fadeOutDuration = 400,
  offsetX = 0,
  offsetY = 0,
  scale = 1,
  className = "",
}: Props) {
  const { motionEnabled } = useMotion();
  const [status, setStatus] = useState<Status>("loading");
  const [revealAll, setRevealAll] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const badgeRef = useRef<HTMLDivElement>(null);

  const imagesRef = useRef<{ real: HTMLImageElement; anime: HTMLImageElement } | null>(null);
  /**
   * Offscreen layers, all at the visible canvas's backing size:
   *  anime/real — each portrait pre-rendered once per resize;
   *  mask       — the feathered reveal (cursor circle + trail + tap-to-reveal);
   *  scratch    — the real photo clipped to the mask.
   */
  const layersRef = useRef<{
    anime: HTMLCanvasElement;
    real: HTMLCanvasElement;
    mask: HTMLCanvasElement;
    scratch: HTMLCanvasElement;
  } | null>(null);
  const sizeRef = useRef({ w: 0, h: 0, dpr: 1 });
  /** Stage position in page coordinates, so pointer moves never measure layout. */
  const originRef = useRef({ x: 0, y: 0 });

  // All pointer state lives in refs; nothing here triggers a React render.
  const pointerRef = useRef({
    inside: false,
    tx: 0,
    ty: 0,
    x: 0,
    y: 0,
    strength: 0,
    /** Tap/keyboard "reveal everything", eased 0..1. */
    all: 0,
    allTarget: 0,
    lastTrailX: -1e4,
    lastTrailY: -1e4,
    touchIntent: "none" as "none" | "reveal" | "scroll",
    startX: 0,
    startY: 0,
  });
  const trailRef = useRef<TrailPoint[]>([]);
  const rafRef = useRef(0);
  const lastPointerTypeRef = useRef<string>("mouse");
  const tickRef = useRef<(now: number) => void>(() => {});
  const lastTimeRef = useRef(0);
  const settingsRef = useRef({ radius, feather, fadeOutDuration, motionEnabled });

  useEffect(() => {
    settingsRef.current = { radius, feather, fadeOutDuration, motionEnabled };
  }, [radius, feather, fadeOutDuration, motionEnabled]);

  /* ---------------- Preload both layers ---------------- */
  useEffect(() => {
    let cancelled = false;
    const real = new Image();
    const anime = new Image();
    let loaded = 0;
    const onLoad = () => {
      loaded += 1;
      if (loaded === 2 && !cancelled) {
        imagesRef.current = { real, anime };
        setStatus("ready");
      }
    };
    const onError = () => {
      if (!cancelled) setStatus("missing");
    };
    real.onload = onLoad;
    anime.onload = onLoad;
    real.onerror = onError;
    anime.onerror = onError;
    real.decoding = "async";
    anime.decoding = "async";
    real.src = realSrc;
    anime.src = animeSrc;
    return () => {
      cancelled = true;
      real.onload = anime.onload = real.onerror = anime.onerror = null;
    };
  }, [realSrc, animeSrc]);

  /* ---------------- Rendering ---------------- */
  /**
   * Strictly masked composite: out = anime × (1 − m) + real × m.
   * The real photo exists only where the mask m is non-zero, so its silhouette can never
   * show around the illustration's edges while idle.
   */
  const renderFrame = useCallback(() => {
    const canvas = canvasRef.current;
    const layers = layersRef.current;
    if (!canvas || !layers) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { dpr } = sizeRef.current;
    const p = pointerRef.current;
    const { radius: r, feather: f, fadeOutDuration: fade } = settingsRef.current;
    const W = canvas.width;
    const H = canvas.height;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, W, H);

    const now = performance.now();
    const trail = trailRef.current;
    while (trail.length && now - trail[0].t > fade * 1.6) trail.shift();

    // Idle: the illustration alone.
    if (p.strength <= 0.001 && p.all <= 0.001 && !trail.length) {
      ctx.drawImage(layers.anime, 0, 0);
      return;
    }

    // 1. Mask.
    const mctx = layers.mask.getContext("2d");
    const sctx = layers.scratch.getContext("2d");
    if (!mctx || !sctx) return;
    mctx.setTransform(1, 0, 0, 1, 0, 0);
    mctx.globalCompositeOperation = "source-over";
    mctx.clearRect(0, 0, W, H);
    if (p.all > 0.001) {
      mctx.fillStyle = `rgba(0,0,0,${p.all})`;
      mctx.fillRect(0, 0, W, H);
    }
    mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const hole = (x: number, y: number, rad: number, alpha: number) => {
      if (alpha <= 0.002 || rad <= 1) return;
      const outer = rad + f;
      const g = mctx.createRadialGradient(x, y, 0, x, y, outer);
      g.addColorStop(0, `rgba(0,0,0,${alpha})`);
      g.addColorStop(Math.max(0, Math.min(0.98, rad / outer)), `rgba(0,0,0,${alpha * 0.92})`);
      g.addColorStop(1, "rgba(0,0,0,0)");
      mctx.fillStyle = g;
      mctx.beginPath();
      mctx.arc(x, y, outer, 0, Math.PI * 2);
      mctx.fill();
    };
    // Decaying trail of recent pointer positions, then the main spotlight.
    for (const pt of trail) {
      const life = 1 - (now - pt.t) / (fade * 1.6);
      hole(pt.x, pt.y, r * (0.45 + 0.4 * life), life * 0.75 * Math.max(p.strength, 0.35));
    }
    hole(p.x, p.y, r, p.strength);

    // 2. Real photo, clipped to the mask (source-in keeps it only where the mask has alpha).
    sctx.setTransform(1, 0, 0, 1, 0, 0);
    sctx.globalCompositeOperation = "source-over";
    sctx.clearRect(0, 0, W, H);
    sctx.drawImage(layers.mask, 0, 0);
    sctx.globalCompositeOperation = "source-in";
    sctx.drawImage(layers.real, 0, 0);
    sctx.globalCompositeOperation = "source-over";

    // 3. Illustration with the same feathered hole erased.
    ctx.drawImage(layers.anime, 0, 0);
    ctx.globalCompositeOperation = "destination-out";
    ctx.drawImage(layers.mask, 0, 0);

    // 4. Add the masked photo: premultiplied sum = anime·(1−m) + real·m, a seamless crossfade.
    ctx.globalCompositeOperation = "lighter";
    ctx.drawImage(layers.scratch, 0, 0);
    ctx.globalCompositeOperation = "source-over";
  }, []);

  const tick = useCallback(
    (now: number) => {
      const p = pointerRef.current;
      const { fadeOutDuration: fade, motionEnabled: motion } = settingsRef.current;
      const dt = lastTimeRef.current ? now - lastTimeRef.current : 16;
      lastTimeRef.current = now;

      // Cursor lag (none when motion is off).
      const k = motion ? 1 - Math.pow(0.001, dt / 1000 / 0.35) : 1;
      p.x += (p.tx - p.x) * k;
      p.y += (p.ty - p.y) * k;

      // Strength eases in while inside, heals over fadeOutDuration after leaving.
      const step = dt / Math.max(1, fade);
      p.strength = p.inside ? Math.min(1, p.strength + step * 2.5) : Math.max(0, p.strength - step);

      // Tap-to-reveal crossfades over ~450ms (instantly with motion off).
      const allStep = motion ? dt / 450 : 1;
      p.all = p.allTarget > p.all ? Math.min(p.allTarget, p.all + allStep) : Math.max(p.allTarget, p.all - allStep);

      // Magnetic badge follows with its own lag.
      const badge = badgeRef.current;
      if (badge) {
        badge.style.transform = `translate3d(${p.x + 46}px, ${p.y + 46}px, 0) translate(-50%, -50%) scale(${0.6 + 0.4 * p.strength})`;
        badge.style.opacity = String(p.strength);
      }

      renderFrame();

      const settling = p.all !== p.allTarget;
      if (p.inside || p.strength > 0 || settling || trailRef.current.length) {
        rafRef.current = requestAnimationFrame((t) => tickRef.current(t));
      } else {
        rafRef.current = 0;
        lastTimeRef.current = 0;
      }
    },
    [renderFrame],
  );

  useEffect(() => {
    tickRef.current = tick;
  }, [tick]);

  const ensureLoop = useCallback(() => {
    if (!rafRef.current) {
      lastTimeRef.current = 0;
      rafRef.current = requestAnimationFrame((t) => tickRef.current(t));
    }
  }, []);

  useEffect(() => {
    pointerRef.current.allTarget = revealAll ? 1 : 0;
    ensureLoop();
  }, [revealAll, ensureLoop]);

  /* ---------------- Layout & canvas sizing ---------------- */
  const measureOrigin = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    originRef.current = { x: rect.left + window.scrollX, y: rect.top + window.scrollY };
  }, []);

  useEffect(() => {
    if (status !== "ready") return;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const imgs = imagesRef.current;
    if (!stage || !canvas || !imgs) return;

    const make = () => document.createElement("canvas");
    const layers = layersRef.current ?? { anime: make(), real: make(), mask: make(), scratch: make() };
    layersRef.current = layers;

    let resizeTimer = 0;
    const layout = () => {
      // Layout size, unaffected by intro transforms.
      const w = Math.max(1, stage.clientWidth);
      const h = Math.max(1, stage.clientHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      sizeRef.current = { w, h, dpr };
      const W = Math.round(w * dpr);
      const H = Math.round(h * dpr);
      for (const c of [canvas, layers.anime, layers.real, layers.mask, layers.scratch]) {
        if (c.width !== W) c.width = W;
        if (c.height !== H) c.height = H;
      }
      const paint = (c: HTMLCanvasElement, img: HTMLImageElement, ox: number, oy: number, s: number) => {
        const cx = c.getContext("2d");
        if (!cx) return;
        cx.setTransform(1, 0, 0, 1, 0, 0);
        cx.clearRect(0, 0, W, H);
        cx.setTransform(dpr, 0, 0, dpr, 0, 0);
        cx.imageSmoothingQuality = "high";
        const r = coverRect(img, w, h, ox, oy, s);
        cx.drawImage(img, r.x, r.y, r.w, r.h);
      };
      paint(layers.real, imgs.real, 0, 0, 1);
      paint(layers.anime, imgs.anime, offsetX * w, offsetY * h, scale);
      measureOrigin();
      renderFrame();
    };

    // Debounced: a window drag-resize repaints the layers once it settles, not every frame.
    const ro = new ResizeObserver(() => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(layout, 120);
    });
    ro.observe(stage);
    layout();
    return () => {
      ro.disconnect();
      window.clearTimeout(resizeTimer);
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    };
  }, [status, offsetX, offsetY, scale, renderFrame, measureOrigin]);

  /* ---------------- Pointer handling ---------------- */
  // Page-space origin + scroll offset: no layout reads while the pointer moves.
  const localPoint = (e: React.PointerEvent) => ({
    x: e.clientX + window.scrollX - originRef.current.x,
    y: e.clientY + window.scrollY - originRef.current.y,
  });

  const pushTrail = (x: number, y: number) => {
    const p = pointerRef.current;
    if (Math.hypot(x - p.lastTrailX, y - p.lastTrailY) > 10) {
      trailRef.current.push({ x, y, t: performance.now() });
      if (trailRef.current.length > 24) trailRef.current.shift();
      p.lastTrailX = x;
      p.lastTrailY = y;
    }
  };

  const onPointerEnter = (e: React.PointerEvent) => {
    if (status !== "ready" || !motionEnabled || e.pointerType === "touch") return;
    // Re-anchor once per hover in case anything above the portrait changed height.
    measureOrigin();
    const p = pointerRef.current;
    const { x, y } = localPoint(e);
    p.inside = true;
    p.tx = x;
    p.ty = y;
    if (p.strength <= 0.01) {
      p.x = x;
      p.y = y;
    }
    ensureLoop();
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (status !== "ready" || !motionEnabled) return;
    const p = pointerRef.current;
    const { x, y } = localPoint(e);

    if (e.pointerType === "touch") {
      if (p.touchIntent === "none") {
        const dx = Math.abs(x - p.startX);
        const dy = Math.abs(y - p.startY);
        if (dx < 6 && dy < 6) return;
        p.touchIntent = dx > dy ? "reveal" : "scroll";
        if (p.touchIntent === "reveal") {
          p.inside = true;
          p.x = x;
          p.y = y;
        }
      }
      if (p.touchIntent !== "reveal") return;
    }

    p.inside = true;
    p.tx = x;
    p.ty = y;
    pushTrail(x, y);
    ensureLoop();
  };

  const onPointerDown = (e: React.PointerEvent) => {
    lastPointerTypeRef.current = e.pointerType;
    if (status !== "ready") return;
    if (e.pointerType !== "touch") return;
    measureOrigin();
    const p = pointerRef.current;
    const { x, y } = localPoint(e);
    p.touchIntent = "none";
    p.startX = x;
    p.startY = y;
    p.tx = x;
    p.ty = y;
  };

  const onPointerLeave = () => {
    const p = pointerRef.current;
    p.inside = false;
    p.touchIntent = "none";
    ensureLoop();
  };

  const toggleAll = () => setRevealAll((v) => !v);

  /* ---------------- Placeholder ---------------- */
  if (status === "missing") {
    return (
      <figure className={`relative ${className}`}>
        <div className="relative flex aspect-[2/3] w-full flex-col justify-between overflow-hidden rounded-[28px] border-2 border-dashed border-ink/30 bg-washi-deep/70 p-6 text-ink">
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-vermilion">Portrait layers missing</p>
            <p className="text-sm leading-relaxed text-ink-muted">
              Place both aligned images in <code className="rounded bg-ink/5 px-1">public/images/</code>:
            </p>
          </div>
          <div className="relative mx-auto h-1/2 w-3/4">
            <div className="absolute inset-0 translate-x-3 translate-y-3 rounded-2xl border border-ink/30 bg-washi p-3 text-xs">
              <span className="font-bold">Bottom</span> · original-photo.webp
            </div>
            <div className="absolute inset-0 rounded-2xl border border-ink bg-washi/90 p-3 text-xs">
              <span className="font-bold">Top</span> · anime-portrait.webp
            </div>
          </div>
          <p className="text-xs leading-relaxed text-ink-muted">
            Same framing and size for both. Fine-tune with the <code>offsetX</code>, <code>offsetY</code> and{" "}
            <code>scale</code> props.
          </p>
        </div>
      </figure>
    );
  }

  const interactiveHint = motionEnabled
    ? "Move your cursor to reveal the real me."
    : "Tap the portrait to reveal the real me.";

  return (
    <figure className={`relative ${className}`}>
      <div
        ref={stageRef}
        role="button"
        tabIndex={0}
        aria-pressed={revealAll}
        aria-label={`${alt}. Illustrated portrait; press to ${revealAll ? "show the illustration" : "reveal the photograph"}.`}
        // Cut-out portraits sit straight on the paper: a faint ink wash behind them,
        // and the waist-level crop fades out instead of ending in a hard edge.
        className="group relative aspect-[2/3] w-full select-none overflow-hidden rounded-[28px] md:cursor-none"
        style={{
          touchAction: "pan-y",
          background: "radial-gradient(ellipse 62% 48% at 52% 46%, rgba(20,20,19,0.07), rgba(20,20,19,0) 70%)",
          WebkitMaskImage: "linear-gradient(to bottom, #000 82%, transparent 100%)",
          maskImage: "linear-gradient(to bottom, #000 82%, transparent 100%)",
        }}
        onPointerEnter={onPointerEnter}
        onPointerMove={onPointerMove}
        onPointerDown={onPointerDown}
        onPointerLeave={onPointerLeave}
        onPointerCancel={onPointerLeave}
        onPointerUp={(e) => e.pointerType === "touch" && onPointerLeave()}
        onClick={() => {
          if (!motionEnabled || lastPointerTypeRef.current === "touch") toggleAll();
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            toggleAll();
          }
        }}
      >
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />
        {status === "loading" && (
          <div className="absolute inset-x-[18%] inset-y-[10%] animate-pulse rounded-[45%] bg-washi-deep/70" aria-hidden="true" />
        )}
        {/* Magnetic REVEAL badge (fine pointers only). */}
        <div
          ref={badgeRef}
          className="pointer-events-none absolute left-0 top-0 hidden h-[68px] w-[68px] items-center justify-center rounded-full bg-ink text-[10px] font-extrabold tracking-[0.22em] text-washi opacity-0 shadow-lg md:flex"
          aria-hidden="true"
        >
          REVEAL
        </div>
      </div>
      <figcaption className="hand mt-3 flex items-center justify-center gap-2 text-center text-xl text-ink-muted">
        <span aria-hidden="true">↖</span>
        <span className="hidden md:inline">{interactiveHint}</span>
        <span className="md:hidden">
          {motionEnabled ? "Swipe sideways or tap to reveal the real me." : "Tap to reveal the real me."}
        </span>
      </figcaption>
    </figure>
  );
}
