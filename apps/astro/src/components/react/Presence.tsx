'use client';

import { type MotionValue, motion, useTransform } from 'motion/react';
import { useRef } from 'react';
import { projectEye } from '~/components/react/presence-eye';
import { REST, usePresenceFace } from '~/components/react/usePresenceFace';
import type { StatusLook } from '~/lib/status';
import '~/styles/presence.css';

function Eye({
  side,
  gaze,
  pitch,
  lid,
  closed,
}: {
  side: -1 | 1;
  gaze: MotionValue<number>;
  pitch: MotionValue<number>;
  lid: MotionValue<number>;
  closed: boolean;
}) {
  const transform = useTransform(() => {
    const { x, y, roll, scaleX, scaleY } = projectEye(
      side,
      gaze.get(),
      pitch.get(),
    );
    return `translate(${18 + x}px, ${18.4 + y}px) rotate(${roll}rad) scale(${scaleX}, ${scaleY * lid.get()})`;
  });
  return (
    <motion.g
      className="presence-eye"
      style={{ transform, transformOrigin: '0px 0px' }}
      data-closed={closed}
    >
      <path
        className="presence-open"
        d="M0 -5.3C1.94 -5.3 2.45 -3.48 2.54 -.63C2.63 2.5 2.5 5.3 0 5.3S-2.63 2.5 -2.54 -.63C-2.45 -3.48 -1.94 -5.3 0 -5.3Z"
        fill="currentColor"
      />
      <path
        className="presence-closed"
        d="M-3 1.5Q0 -5 3 1.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <circle
        className="presence-catchlight"
        cx="-0.6"
        cy="-2.6"
        r="0.93"
        fill="#ffffdf"
      />
      <ellipse
        className="presence-blush"
        cx={side * 5}
        cy="5"
        rx="3"
        ry="1.7"
        fill="#ffaca7"
      />
    </motion.g>
  );
}

function Sprout() {
  return (
    <svg className="presence-sprout" width="24" height="19" viewBox="0 0 24 19">
      <path
        d="M12 18Q12 11 10 8"
        stroke="hsl(var(--background))"
        strokeWidth="6"
      />
      <path d="M12 18Q12 11 10 8" stroke="currentColor" strokeWidth="2.6" />
      <g
        stroke="hsl(var(--background))"
        strokeWidth="1.6"
        strokeLinejoin="round"
      >
        <path d="M11 11C4 12 1 7 1 1C8 1 12 4 11 11Z" fill="currentColor" />
        <path
          d="M12 12C13 5 18 4 23 5C22 11 18 14 12 12Z"
          fill="color-mix(in srgb, currentColor 70%, white)"
        />
      </g>
    </svg>
  );
}

export default function Presence({ look }: { look: StatusLook }) {
  const button = useRef<HTMLButtonElement>(null);
  const {
    face,
    instant,
    gaze,
    pitch,
    leanX,
    leanY,
    lid,
    size,
    pressure,
    tilt,
  } = usePresenceFace(button);
  // The character has no mouth. The eyes carry every expression at 36px.
  const blush = face === 'sprout' || face === 'giggle' || face === 'love';
  const happyEyes = blush || face === 'thanks';
  // The head opens toward the portrait to clear the job title on small screens.
  const inset = useTransform(size, [REST, 1], [4, 0]);
  const x = useTransform(() => inset.get() + leanX.get() * 1.95);
  const y = useTransform(leanY, (v) => v * 1.65);
  const angle = useTransform(() => (gaze.get() - leanX.get()) * 6);
  const scaleX = useTransform(pressure, (v) => 1 + v * 0.12);
  const scaleY = useTransform(pressure, (v) => 1 - v * 0.18);
  // Two concentric discs keep the cutout at 2px throughout the size change.
  const ring = useTransform(size, (v) => v + 2 / 18);
  const opacity = useTransform(size, [0.53, 0.92], [0, 1]);

  return (
    <button
      ref={button}
      type="button"
      className="presence"
      aria-label="Say hello"
      data-face={face}
      data-blush={blush}
      data-instant={instant}
      data-cursor="label"
      data-cursor-label={look.label}
      data-cursor-tint={look.dot}
      data-cursor-active
      style={{ color: look.dot }}
    >
      <motion.span
        aria-hidden="true"
        className="presence-body"
        style={{ x, y, scaleX, scaleY, rotate: tilt }}
      >
        <motion.span className="presence-ring" style={{ scale: ring }} />
        <Sprout />
        <motion.span className="presence-head" style={{ scale: size }}>
          <motion.span
            className="presence-features"
            style={{ opacity, rotate: angle }}
          >
            <svg
              className="presence-eyes"
              width="36"
              height="36"
              viewBox="0 0 36 36"
            >
              <Eye
                side={-1}
                gaze={gaze}
                pitch={pitch}
                lid={lid}
                closed={happyEyes}
              />
              <Eye
                side={1}
                gaze={gaze}
                pitch={pitch}
                lid={lid}
                closed={happyEyes || face === 'wink'}
              />
            </svg>
          </motion.span>
        </motion.span>
        <svg
          className="presence-glint"
          width="12"
          height="12"
          viewBox="0 0 12 12"
          fill="none"
        >
          <path
            d="M2 6 4 2M6 9 10 7"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
        <svg
          className="presence-heart"
          width="14"
          height="14"
          viewBox="0 0 14 14"
        >
          <path
            d="M7 4C3-1 0 3 1 6Q1.5 8.5 7 12.5Q12.5 8.5 13 6C14 3 11-1 7 4Z"
            fill="#ff87ab"
            stroke="hsl(var(--background))"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </svg>
      </motion.span>
    </button>
  );
}
