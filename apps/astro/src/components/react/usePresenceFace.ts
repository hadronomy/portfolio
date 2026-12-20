import { animate, useMotionValue, useSpring } from 'motion/react';
import { type RefObject, useEffect, useState } from 'react';
import {
  type Attention,
  createAttention,
} from '~/components/react/presence-attention';
import { play } from '~/lib/sound';

// The eyes find the pointer first. The head follows a little later.
const GAZE = { stiffness: 780, damping: 34, mass: 0.42 };
const LEAN = { stiffness: 182, damping: 20, mass: 0.85 };
export const REST = 12 / 36;
const HOLD_MS = 480;
const BURST_PAUSE_MS = 400;
const PET_DISTANCE = 32;

type Face =
  | 'rest'
  | Attention
  | 'awake'
  | 'press'
  | 'wink'
  | 'giggle'
  | 'sprout'
  | 'love'
  | 'thanks';
const SQUEEZE: Partial<Record<Face, number>> = {
  press: 1,
  sprout: 0.34,
  drowsy: 0.1,
  sleep: 0.3,
};
type Point = { x: number; y: number };

export function usePresenceFace(button: RefObject<HTMLButtonElement | null>) {
  const [pose, setPose] = useState<{ face: Face; instant: boolean }>({
    face: 'rest',
    instant: true,
  });
  const gaze = useSpring(0, GAZE);
  const pitch = useSpring(0, GAZE);
  const leanX = useSpring(0, LEAN);
  const leanY = useSpring(0, LEAN);
  const size = useSpring(REST, { stiffness: 400, damping: 30 });
  const pressure = useMotionValue(0);
  const tilt = useSpring(0, { stiffness: 390, damping: 21 });
  const lid = useMotionValue(1);

  useEffect(() => {
    const target = button.current;
    if (!target) return;
    const controller = new AbortController();
    const { signal } = controller;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let face: Face = 'rest';
    let near = false;
    let focused = false;
    let centre: Point;
    let pointer: Point | undefined;
    const direction: Point = { x: 0, y: 0 };
    let press:
      | { id: number; x: number; distance: number; hold: number }
      | undefined;
    let taps = 0;
    let lastTap = -Infinity;
    let reaction = 0;
    let blink = 0;
    let lastBlink = -Infinity;
    const offset = { x: 0, y: 0 };
    const attention = createAttention(show);

    function watching() {
      return (
        face === 'watch' ||
        face === 'curious' ||
        face === 'shy' ||
        face === 'drowsy'
      );
    }

    const measure = () => {
      const box = target.getBoundingClientRect();
      centre = {
        x: box.left + box.width / 2 + window.scrollX,
        y: box.top + box.height / 2 + window.scrollY,
      };
    };

    function look(x: number, y: number, instant: boolean) {
      const update = instant ? 'jump' : 'set';
      gaze[update](x);
      pitch[update](y);
      leanX[update](x);
      leanY[update](y);
    }

    function blinkOnce(quick = false) {
      const now = performance.now();
      if (now - lastBlink < 1250 || lid.isAnimating()) return;
      lastBlink = now;
      animate(lid, [1, quick ? 0.24 : 0.08, 1], {
        duration: quick ? 0.125 : 0.18,
        times: [0, 0.38, 1],
        ease: 'easeInOut',
      });
    }

    function scheduleBlink() {
      blink = window.setTimeout(
        () => {
          blinkOnce();
          scheduleBlink();
        },
        3500 + Math.random() * 3500,
      );
    }

    function followPointer() {
      // The difference between the new bearing and the slower head measures
      // the turn without depending on the mouse's polling rate.
      const turn = Math.hypot(
        direction.x - leanX.get(),
        direction.y - leanY.get(),
      );
      if (turn > 1.18) blinkOnce(true);
      look(direction.x, direction.y, false);
    }

    function show(next: Face, immediate = false) {
      window.clearTimeout(reaction);
      window.clearTimeout(blink);
      face = next;
      const instant = immediate || reduced.matches || focused;
      setPose((pose) =>
        pose.face === next && pose.instant === instant
          ? pose
          : { face: next, instant },
      );
      const following = watching() && !focused && !reduced.matches;
      if (!following) attention.stop();
      if (instant || !following) lid.jump(1);
      const scale = face === 'rest' ? REST : face === 'sleep' ? 0.94 : 1;
      const tapping = face === 'giggle';
      const squeeze = tapping && press ? 0.72 : (SQUEEZE[face] ?? 0);
      if (instant) {
        size.jump(scale);
        pressure.jump(0);
        tilt.jump(0);
      } else {
        size.set(scale);
        const side = direction.x < 0 ? -1 : 1;
        if (face === 'curious') tilt.set(side * 9);
        else if (face === 'shy') tilt.set(-side * 6);
        else if (face === 'drowsy') tilt.set(side * 4);
        else tilt.set(tapping ? (taps % 2 ? -5.5 : 5.5) : 0);
        // A fast tap can end before the first frame. Carry its remaining
        // compression into the release without snapping the spring to a pose.
        const release = !press && (tapping || face === 'wink');
        const impulse = Math.max(0, 0.52 - pressure.get()) * 38;
        animate(pressure, squeeze, {
          type: 'spring',
          stiffness: 680,
          damping: press ? 31 : 21,
          ...(release ? { velocity: impulse } : {}),
        });
      }
      if (following) {
        attention.follow(offset.x, offset.y);
        scheduleBlink();
        if (face === 'shy') {
          blinkOnce(true);
          look(direction.x < 0 ? 0.4 : -0.4, 0.48, false);
        } else if (face === 'drowsy') {
          look(direction.x * 0.56, 0.38, false);
        } else {
          look(direction.x, direction.y, instant);
        }
      } else if (face === 'awake') {
        look(direction.x, direction.y, instant);
      } else {
        look(0, face === 'sleep' ? 0.65 : face === 'wink' ? -0.22 : 0, instant);
      }
    }

    function settle(instant = false) {
      show(near || focused ? 'watch' : 'rest', instant);
    }

    function react(
      next: 'wink' | 'love' | 'awake' | 'thanks',
      ms: number,
      instant = false,
    ) {
      show(next, instant);
      reaction = window.setTimeout(() => settle(instant), ms);
    }

    function track() {
      if (!pointer || reduced.matches) return;
      const dx = pointer.x + window.scrollX - centre.x;
      const dy = pointer.y + window.scrollY - centre.y;
      const d = Math.hypot(dx, dy);
      // A wider exit radius keeps the face open near the boundary.
      near = d < (near ? 156 : 140);
      if (near) {
        // Soften the turn near the center and ease into the outer angles.
        offset.x = dx;
        offset.y = dy;
        const distance = Math.hypot(35, d);
        direction.x = dx / distance;
        direction.y = dy / distance;
      }
      if (press || focused) return;
      if (face === 'rest' && near) show('watch');
      else if (watching() || face === 'sleep' || face === 'awake') {
        if (!near) return show('rest');
        if (face === 'sleep') return react('awake', 360);
        if (face !== 'awake') attention.follow(dx, dy);
        if (face === 'watch' || face === 'awake') followPointer();
      }
    }

    function endPress() {
      if (!press) return;
      window.clearTimeout(press.hold);
      press = undefined;
    }

    function move(event: PointerEvent) {
      if (event.pointerType === 'mouse') {
        pointer = { x: event.clientX, y: event.clientY };
        track();
      }
      if (press?.id !== event.pointerId) return;
      // A horizontal stroke pets the face. Vertical movement belongs to scrolling.
      press.distance += Math.abs(event.clientX - press.x);
      press.x = event.clientX;
      if (face === 'press' && press.distance >= PET_DISTANCE) show('giggle');
      if (
        !reduced.matches &&
        (face === 'sprout' || press.distance >= PET_DISTANCE)
      ) {
        const stroke = Math.tanh((event.pageX - centre.x) / 22);
        tilt.set(stroke * 16);
        look(stroke * 0.36, -0.2, false);
      }
    }

    const down = (event: PointerEvent) => {
      if (press || !event.isPrimary || event.button !== 0) return;
      focused = false;
      if (event.pointerType !== 'mouse') {
        near = false;
        pointer = undefined;
      }
      target.setPointerCapture(event.pointerId);
      // A hold belongs to one pointer press. Taps cannot add their time together.
      press = {
        id: event.pointerId,
        x: event.clientX,
        distance: 0,
        hold: window.setTimeout(() => show('sprout'), HOLD_MS),
      };
      if (performance.now() - lastTap >= BURST_PAUSE_MS) taps = 0;
      taps++;
      show(taps === 1 ? 'press' : 'giggle');
    };

    function release(event: PointerEvent) {
      if (press?.id !== event.pointerId) return;
      const pet = press.distance >= PET_DISTANCE;
      endPress();
      const tap = event.type === 'pointerup' && face !== 'sprout' && !pet;
      lastTap = tap ? performance.now() : -Infinity;
      if (event.type !== 'pointerup') return settle();
      if (face === 'sprout' || pet) {
        play(face === 'sprout' ? 'bloom' : 'giggle');
        react('love', 1250);
        return;
      }

      if (face === 'press') {
        react('wink', 780);
        play('hello');
        return;
      }

      // Each tap moves the body. The expression lasts for the whole run.
      show('giggle');
      if (taps === 2) play('giggle');
      reaction =
        taps >= 4
          ? window.setTimeout(() => react('love', 940), BURST_PAUSE_MS)
          : window.setTimeout(() => settle(), 720);
    }

    function reset() {
      endPress();
      lastTap = -Infinity;
      pointer = undefined;
      near = false;
      focused = false;
      show('rest', true);
    }

    measure();
    window.addEventListener(
      'resize',
      () => {
        measure();
        track();
      },
      { signal },
    );
    document.addEventListener('astro:page-load', measure, { signal });
    document.addEventListener('pointermove', move, { signal, passive: true });
    document.addEventListener('scroll', track, { signal, passive: true });
    document.addEventListener(
      'pointerleave',
      (event) => {
        if (event.pointerType !== 'mouse') return;
        pointer = undefined;
        near = false;
        if (!press && !focused) settle();
      },
      { signal },
    );
    window.addEventListener('blur', reset, { signal });
    document.addEventListener('visibilitychange', reset, { signal });
    reduced.addEventListener('change', reset, { signal });
    target.addEventListener('pointerdown', down, { signal });
    target.addEventListener('pointerup', release, { signal });
    target.addEventListener('pointercancel', release, { signal });
    target.addEventListener('lostpointercapture', release, { signal });
    target.addEventListener(
      'focus',
      () => {
        if (press || !target.matches(':focus-visible')) return;
        focused = true;
        show('watch', true);
      },
      { signal },
    );
    target.addEventListener(
      'blur',
      () => {
        if (!focused) return;
        focused = false;
        settle(true);
      },
      { signal },
    );
    target.addEventListener(
      'click',
      (event) => {
        if (event.detail || press) return;
        react('love', 1250, true);
        play('giggle');
      },
      { signal },
    );
    document.addEventListener(
      'email-copied',
      (event) => {
        if (press || document.hidden) return;
        react(
          'thanks',
          1150,
          !(event instanceof CustomEvent && event.detail?.pointer),
        );
      },
      { signal },
    );

    return () => {
      controller.abort();
      endPress();
      window.clearTimeout(reaction);
      attention.stop();
      window.clearTimeout(blink);
      lid.stop();
      pressure.stop();
    };
  }, [button, gaze, pitch, leanX, leanY, size, pressure, tilt, lid]);

  return { ...pose, gaze, pitch, leanX, leanY, size, pressure, tilt, lid };
}
