"use client";

import {
  type PointerEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
} from "react";

/** Time constant of the follow lag; higher = lazier follow. */
const LAG_SECONDS = 0.6;

type Point = { x: number; y: number };

/** Wrap into [0, 1). 0 and 1 render identically (one full tile of shift). */
const wrap = (v: number) => ((v % 1) + 1) % 1;

/** Shortest signed distance from `from` to `to` on a loop of length 1. */
const wrappedDelta = (from: number, to: number) => {
  const d = to - from;
  return d - Math.round(d);
};

/**
 * Wraps a card's picture and exposes the cursor's position over it as the
 * CSS variables `--mx` (0 at the left edge, 1 at the right edge) and `--my`
 * (0 at the top edge, 1 at the bottom edge), for a picture that wraps on
 * both axes to follow the cursor (EventFeatured's grid cards).
 *
 * The values ease towards the cursor with a short lag. Because the picture
 * wraps on both axes, easing takes the shortest wrapped path, so re-entering
 * at the opposite edge doesn't slide the picture the long way round.
 *
 * Values are written straight to the element's style, so pointer moves don't
 * trigger React re-renders. They're left in place on pointer leave, so the
 * picture settles where the cursor left it. Mouse only: a touch shouldn't
 * drag the picture about.
 *
 * From fylkingen-2026's profile cards (ProfileMember).
 */
export const PointerTrackingCard = ({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) => {
  const elRef = useRef<HTMLDivElement>(null);
  const target = useRef<Point>({ x: 0, y: 0 });
  const current = useRef<Point>({ x: 0, y: 0 });
  const frame = useRef<number | null>(null);
  const lastTime = useRef<number | null>(null);

  const tick = useCallback((time: number) => {
    const el = elRef.current;
    if (!el) return;

    const dt = lastTime.current === null ? 0 : (time - lastTime.current) / 1000;
    lastTime.current = time;
    // Frame-rate independent exponential easing.
    const t = 1 - Math.exp(-dt / LAG_SECONDS);

    const dx = wrappedDelta(current.current.x, target.current.x);
    const dy = wrappedDelta(current.current.y, target.current.y);
    current.current = {
      x: wrap(current.current.x + dx * t),
      y: wrap(current.current.y + dy * t),
    };
    el.style.setProperty("--mx", current.current.x.toFixed(4));
    el.style.setProperty("--my", current.current.y.toFixed(4));

    if (Math.abs(dx) < 0.0005 && Math.abs(dy) < 0.0005) {
      // Settled: stop the loop until the pointer moves again.
      frame.current = null;
      lastTime.current = null;
      return;
    }
    frame.current = requestAnimationFrame(tick);
  }, []);

  const handlePointerMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (event.pointerType !== "mouse") return;
      const rect = event.currentTarget.getBoundingClientRect();
      const clamp = (v: number) => Math.min(Math.max(v, 0), 1);
      target.current = {
        x: wrap(clamp((event.clientX - rect.left) / rect.width)),
        y: wrap(clamp((event.clientY - rect.top) / rect.height)),
      };
      if (frame.current === null) {
        frame.current = requestAnimationFrame(tick);
      }
    },
    [tick],
  );

  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    },
    [],
  );

  return (
    <div ref={elRef} className={className} onPointerMove={handlePointerMove}>
      {children}
    </div>
  );
};
