"use client";

import { useEffect, useRef } from "react";

// Cursor/finger "image trail" of ingredient icons for the landing page.
// One rAF loop writes transforms straight to the DOM so React never re-renders per particle.

const CELEBRATE_EVENT = "landing:celebrate";

/** Rings of stamps around a viewport point, e.g. when an access request is sent. */
export function celebrateAt(x: number, y: number) {
  window.dispatchEvent(new CustomEvent(CELEBRATE_EVENT, { detail: { x, y } }));
}

type Particle = {
  el: HTMLImageElement;
  kind: "stamp" | "toss";
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  size: number;
  age: number;
  life: number;
  phase: number;
};

const MAX_PARTICLES = 70;
const STAMP_SPACING = 92; // px of pointer travel between stamps
const STAMP_LIFE = 2600;
const TOSS_LIFE = 2200;
const GRAVITY = 0.0022; // px/ms²
const INTRO_DELAY = 700; // let the text arrive first
const INTRO_STAMPS = 7;
const INTRO_STAGGER = 170;
const INTRO_MIN_GAP = 120; // px between intro stamps

/**
 * Areas the intro must keep clear of: the hero's children and the footer, padded.
 * Full-width wrappers (the form row) stand in for their content box.
 */
function blockedRects(pad: number) {
  return [...document.querySelectorAll("[data-landing-hero] > *, [data-landing-footer] > *")].map((el) => {
    const box =
      el.clientWidth >= (el.parentElement?.clientWidth ?? 0) - 1 && el.firstElementChild ? el.firstElementChild : el;
    const r = box.getBoundingClientRect();
    return { left: r.left - pad, top: r.top - pad, right: r.right + pad, bottom: r.bottom + pad };
  });
}
const PRELOAD_AHEAD = 24;

const iconSrc = (name: string) => `/icons/ingredients/${name}.svg`;
const rand = (min: number, max: number) => min + Math.random() * (max - min);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeOutBack = (t: number) => {
  const c1 = 1.70158;
  return 1 + (c1 + 1) * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

export function StampTrail({ icons }: { icons: string[] }) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || icons.length === 0) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Shuffled queue, preloaded a little ahead so stamps never appear blank.
    const queue = [...icons].sort(() => Math.random() - 0.5);
    let queueIndex = 0;
    const preloaded = new Set<number>();
    const preloadAhead = () => {
      for (let k = queueIndex; k < queueIndex + PRELOAD_AHEAD; k++) {
        const i = k % queue.length;
        if (preloaded.has(i)) continue;
        preloaded.add(i);
        new Image().src = iconSrc(queue[i]);
      }
    };
    const nextIcon = () => {
      const name = queue[queueIndex++ % queue.length];
      preloadAhead();
      return name;
    };
    preloadAhead();

    const particles: Particle[] = [];
    const spawn = (kind: Particle["kind"], x: number, y: number, vx = 0, vy = 0) => {
      if (particles.length >= MAX_PARTICLES) particles.shift()!.el.remove();
      const size = kind === "stamp" ? rand(56, 76) : rand(40, 58);
      const el = document.createElement("img");
      el.src = iconSrc(nextIcon());
      el.alt = "";
      el.draggable = false;
      el.style.cssText = `position:absolute;left:0;top:0;width:${size}px;height:${size}px;will-change:transform,opacity;opacity:0;`;
      root.appendChild(el);
      particles.push({
        el,
        kind,
        x,
        y,
        vx,
        vy,
        vr: kind === "toss" ? rand(-0.5, 0.5) : 0,
        rot: rand(-25, 25),
        size,
        age: 0,
        life: kind === "stamp" ? STAMP_LIFE : TOSS_LIFE,
        phase: rand(0, Math.PI * 2),
      });
    };

    const burst = (x: number, y: number) => {
      const count = 14;
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + rand(-0.2, 0.2);
        const speed = rand(0.35, 0.75);
        spawn("toss", x, y, Math.cos(angle) * speed, Math.sin(angle) * speed - 0.35);
      }
    };

    const timers: number[] = [];
    const ring = (x: number, y: number, count: number, radius: number) => {
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
        timers.push(
          window.setTimeout(
            () => spawn("stamp", x + Math.cos(angle) * radius, y + Math.sin(angle) * radius),
            i * 45,
          ),
        );
      }
    };

    let last: { x: number; y: number } | null = null;
    let travelled = 0;
    const trailTo = (x: number, y: number) => {
      if (last) {
        travelled += Math.hypot(x - last.x, y - last.y);
        if (travelled >= STAMP_SPACING) {
          travelled = 0;
          spawn("stamp", x, y);
        }
      }
      last = { x, y };
    };

    // Intro: a few stamps pop up one by one in the empty space around the content, hinting that the
    // page reacts. Independent of the pointer, so a cursor already on the page doesn't cancel it.
    if (!reduced) {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const blocked = blockedRects(52); // half the largest stamp rotated 25° (~95px), plus a little air
      const isFree = (x: number, y: number) =>
        !blocked.some((r) => x > r.left && x < r.right && y > r.top && y < r.bottom);
      const points: { x: number; y: number }[] = [];
      for (let tries = 0; tries < 400 && points.length < INTRO_STAMPS; tries++) {
        const x = rand(44, w - 44);
        const y = rand(44, h - 44);
        if (!isFree(x, y) || points.some((p) => Math.hypot(p.x - x, p.y - y) < INTRO_MIN_GAP)) continue;
        points.push({ x, y });
      }
      points.forEach((p, i) =>
        timers.push(window.setTimeout(() => spawn("stamp", p.x, p.y), INTRO_DELAY + i * INTRO_STAGGER)),
      );
    }

    // Mouse stamps on hover; touch stamps while the finger drags (the page disables panning).
    const onPointerMove = (e: PointerEvent) => {
      if (!reduced) trailTo(e.clientX, e.clientY);
    };
    const onPointerDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest("a,button,input,label,[role=button]")) return;
      last = { x: e.clientX, y: e.clientY };
      // A mouse click throws a burst. A touch is the start of a drawing: one stamp, then the drag continues it.
      if (reduced || e.pointerType !== "mouse") spawn("stamp", e.clientX, e.clientY);
      else burst(e.clientX, e.clientY);
    };
    const onPointerEnd = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") last = null;
    };
    const onLeave = () => {
      last = null;
    };
    const onCelebrate = (e: Event) => {
      if (reduced) return;
      const { x, y } = (e as CustomEvent<{ x: number; y: number }>).detail;
      ring(x, y, 10, 150);
      timers.push(window.setTimeout(() => ring(x, y, 14, 260), 260));
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointerup", onPointerEnd);
    window.addEventListener("pointercancel", onPointerEnd);
    window.addEventListener(CELEBRATE_EVENT, onCelebrate);
    document.documentElement.addEventListener("pointerleave", onLeave);

    let raf = 0;
    let prev = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(48, now - prev);
      prev = now;

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.age += dt;
        if (p.age >= p.life) {
          p.el.remove();
          particles.splice(i, 1);
          continue;
        }

        let scale = 1;
        let opacity = 1;
        let rot = p.rot;

        if (reduced) {
          opacity = 1 - clamp01((p.age - (p.life - 300)) / 300);
        } else if (p.kind === "stamp") {
          // Plop in with overshoot, wobble that settles, then pop like a bubble.
          const enter = clamp01(p.age / 260);
          scale = easeOutBack(enter);
          rot =
            p.rot -
            30 * (1 - easeOut(enter)) +
            Math.sin(p.age / 110 + p.phase) * 5 * (1 - clamp01(p.age / 1400));
          const exit = clamp01((p.age - (p.life - 240)) / 240);
          if (exit > 0) {
            scale = exit < 0.4 ? 1 + exit * 0.6 : (1.24 * (1 - exit)) / 0.6;
            opacity = 1 - clamp01((exit - 0.4) / 0.6);
          }
          opacity *= clamp01(p.age / 60);
        } else {
          p.vy += GRAVITY * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += p.vr * dt;
          rot = p.rot;
          scale = easeOutBack(clamp01(p.age / 140));
          opacity = 1 - clamp01((p.age - (p.life - 300)) / 300);
          if (p.y > window.innerHeight + 120) p.age = p.life;
        }

        const half = p.size / 2;
        p.el.style.transform = `translate3d(${p.x - half}px,${p.y - half}px,0) rotate(${rot}deg) scale(${scale})`;
        p.el.style.opacity = String(opacity);
      }

      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerEnd);
      window.removeEventListener("pointercancel", onPointerEnd);
      window.removeEventListener(CELEBRATE_EVENT, onCelebrate);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      root.replaceChildren();
    };
  }, [icons]);

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    />
  );
}
