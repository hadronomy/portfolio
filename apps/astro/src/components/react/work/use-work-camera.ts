import { animate, useMotionValue, useReducedMotion } from 'motion/react';
import {
  type CSSProperties,
  useCallback,
  useLayoutEffect,
  useRef,
} from 'react';
import {
  compositionBounds,
  type PrintPlacement,
  printHeight,
} from '~/components/react/work/canvas-layout';

/** A region of the canvas to fit into the stage, and the room left around it. */
interface Shot {
  x: number;
  y: number;
  width: number;
  height: number;
  maxScale: number;
  padX: number;
  padY: number;
}

/** Below this stage width the opening view is one print, not the whole stack. */
export const NARROW_STAGE = 700;

function wholeShot(prints: readonly PrintPlacement[]): Shot {
  return { ...compositionBounds(prints), maxScale: 1, padX: 64, padY: 72 };
}

function printShot(print: PrintPlacement, maxScale: number): Shot {
  return {
    x: print.x,
    y: print.y,
    width: print.width,
    height: printHeight(print.width),
    maxScale,
    padX: 88,
    padY: 112,
  };
}

function openingShot(
  prints: readonly PrintPlacement[],
  index: number,
  narrow: boolean,
) {
  return narrow ? printShot(prints[index], 0.95) : wholeShot(prints);
}

function frame(shot: Shot, width: number, height: number) {
  const scale = Math.min(
    shot.maxScale,
    (width - shot.padX) / shot.width,
    (height - shot.padY) / shot.height,
  );
  return { x: -shot.x * scale, y: -shot.y * scale, scale };
}

/**
 * The opening view as CSS custom properties, so the server-rendered stage is
 * framed before the island hydrates; on a phone that is a second or more.
 * `100cqw` and `100cqh` are the stage, and `tan(atan2(a, b))` is `a / b` as
 * a plain number, which `scale` needs. canvas.css picks the narrow or wide
 * set with a container query at `NARROW_STAGE`.
 */
export function openingStyle(
  prints: readonly PrintPlacement[],
  index: number,
): CSSProperties {
  const vars = (name: string, shot: Shot) => ({
    [`--${name}-scale`]: `min(${shot.maxScale}, tan(atan2(100cqw - ${shot.padX}px, ${shot.width}px)), tan(atan2(100cqh - ${shot.padY}px, ${shot.height}px)))`,
    [`--${name}-x`]: `${-shot.x}px`,
    [`--${name}-y`]: `${-shot.y}px`,
  });
  return {
    ...vars('wide', openingShot(prints, index, false)),
    ...vars('narrow', openingShot(prints, index, true)),
  } as CSSProperties;
}

export function useWorkCamera(
  placements: readonly PrintPlacement[],
  initialIndex: number,
) {
  const viewport = useRef<HTMLElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const scale = useMotionValue(1);
  const reduced = useReducedMotion();
  const initial = useRef({ placements, initialIndex });
  // Where the opening view sits; the ground drifts relative to it, so it rests
  // where the server drew it.
  const home = useRef({ x: 0, y: 0 });
  useLayoutEffect(() => {
    initial.current = { placements, initialIndex };
  }, [placements, initialIndex]);

  const move = useCallback(
    (next: { x: number; y: number; scale: number }, instant = false) => {
      x.stop();
      y.stop();
      scale.stop();
      const target = Math.max(0.1, Math.min(1.6, next.scale));
      if (instant || reduced) {
        x.jump(next.x);
        y.jump(next.y);
        scale.jump(target);
        return;
      }
      const spring = {
        type: 'spring',
        stiffness: 220,
        damping: 30,
        mass: 0.7,
      } as const;
      animate(x, next.x, spring);
      animate(y, next.y, spring);
      animate(scale, target, spring);
    },
    [x, y, scale, reduced],
  );

  function fit(instant = false, prints = placements) {
    const element = viewport.current;
    if (!element) return;
    move(
      frame(wholeShot(prints), element.clientWidth, element.clientHeight),
      instant,
    );
  }

  function focus(index: number, instant = false, prints = placements) {
    const element = viewport.current;
    const print = prints[index];
    if (!element || !print) return;
    move(
      frame(printShot(print, 1.12), element.clientWidth, element.clientHeight),
      instant,
    );
  }

  function zoomBy(factor: number, instant = false) {
    const currentScale = scale.get();
    const nextScale = Math.max(0.1, Math.min(1.6, currentScale * factor));
    move(
      {
        x: (x.get() * nextScale) / currentScale,
        y: (y.get() * nextScale) / currentScale,
        scale: nextScale,
      },
      instant,
    );
  }

  useLayoutEffect(() => {
    const element = viewport.current;
    if (!element) return;
    let previousSize = '';
    const sync = () => {
      const size = `${element.clientWidth}:${element.clientHeight}`;
      if (size === previousSize) return;
      previousSize = size;
      const { placements: prints, initialIndex: index } = initial.current;
      const narrow = element.clientWidth < NARROW_STAGE;
      const view = frame(
        openingShot(prints, index, narrow),
        element.clientWidth,
        element.clientHeight,
      );
      home.current = { x: view.x, y: view.y };
      move(view, true);
      // Hands the stage from the CSS opening view to the motion values. Both
      // land before the next paint: motion writes its transform in a frame
      // callback, and this attribute is already set by then.
      element.dataset.framed = '';
    };
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(element);
    return () => {
      observer.disconnect();
      x.stop();
      y.stop();
      scale.stop();
    };
  }, [move, x, y, scale]);

  return { viewport, x, y, scale, home, move, fit, focus, zoomBy };
}
