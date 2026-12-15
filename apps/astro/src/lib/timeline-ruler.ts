import { cancelFrame, frame, springValue } from 'motion';

function falloff(distance: number, radius: number) {
  const t = Math.min(1, Math.abs(distance) / radius);
  return (1 - t * t) ** 3;
}

// The lens moves in page coordinates. Each graduation stays fixed to its year.
export function attachRuler(list: HTMLElement) {
  const fine = matchMedia(
    '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)',
  );
  const lens = springValue<number>(0, {
    stiffness: 710,
    damping: 42,
    mass: 0.72,
  });
  const strength = springValue<number>(0, {
    stiffness: 440,
    damping: 32,
    mass: 0.65,
  });
  let ticks: { el: HTMLElement; y: number; level: number }[] = [];
  let rails: { el: HTMLElement; y: number }[] = [];
  let pointerY: number | undefined;

  function paint() {
    const center = lens.get();
    const gain = Math.max(0, Math.min(1, strength.get()));
    // Both sides of a junction sample the same gradient in page coordinates.
    for (const { el, y } of rails) {
      el.style.setProperty('--beam', `${center - y}px`);
      el.style.setProperty('--gain', String(gain));
      el.style.setProperty(
        '--proximity',
        String(gain * falloff(center - y, 92)),
      );
    }
    for (const tick of ticks) {
      const level =
        Math.round(gain * falloff(tick.y - center, 38) * 1000) / 1000;
      if (tick.level === level) continue;
      tick.el.style.setProperty('--rise', String(level));
      tick.level = level;
    }
  }

  function measure() {
    rails = Array.from(list.querySelectorAll<HTMLElement>('.rail'), (el) => ({
      el,
      y: el.getBoundingClientRect().top + window.scrollY,
    }));
    ticks = Array.from(
      list.querySelectorAll<HTMLElement>('.ticks i'),
      (el) => ({
        el,
        y: el.getBoundingClientRect().top + window.scrollY,
        level: -1,
      }),
    );
  }

  function followScroll() {
    if (pointerY !== undefined) lens.set(pointerY + window.scrollY);
  }

  function move(event: PointerEvent) {
    if (!fine.matches || event.pointerType === 'touch') return;
    if (pointerY === undefined) {
      measure();
      if (strength.get() < 0.04) lens.jump(event.pageY);
      strength.set(1);
      window.addEventListener('scroll', followScroll, { passive: true });
    }
    pointerY = event.clientY;
    lens.set(event.pageY);
  }

  function leave() {
    pointerY = undefined;
    window.removeEventListener('scroll', followScroll);
    strength.set(0);
  }

  function reset() {
    leave();
    lens.stop();
    strength.jump(0);
  }

  function onFocus(event: FocusEvent) {
    if (
      event.target instanceof Element &&
      event.target.matches(':focus-visible')
    )
      reset();
  }

  const observer = new ResizeObserver(() => {
    if (pointerY !== undefined) {
      measure();
      paint();
    }
  });
  observer.observe(list);
  const schedule = () => frame.render(paint);
  lens.on('change', schedule);
  strength.on('change', schedule);
  list.addEventListener('pointermove', move);
  list.addEventListener('pointerleave', leave);
  list.addEventListener('pointercancel', leave);
  list.addEventListener('focusin', onFocus);
  fine.addEventListener('change', reset);
  return () => {
    reset();
    cancelFrame(paint);
    observer.disconnect();
    lens.destroy();
    strength.destroy();
    list.removeEventListener('pointermove', move);
    list.removeEventListener('pointerleave', leave);
    list.removeEventListener('pointercancel', leave);
    list.removeEventListener('focusin', onFocus);
    fine.removeEventListener('change', reset);
  };
}
