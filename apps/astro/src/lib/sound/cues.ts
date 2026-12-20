import type { Layer } from '@web-kits/audio';

// Pitches in Hz, times in seconds. A small drop in pitch gives a key its weight.
function knock(hz: number, gain = 0.058, delay = 0, decay = 0.048): Layer {
  return {
    source: { type: 'sine', frequency: { start: hz, end: hz * 0.66 } },
    envelope: { attack: 0.0015, decay },
    gain,
    delay,
  };
}

function note(hz: number, gain: number, delay: number, decay: number): Layer {
  return {
    source: { type: 'sine', frequency: hz },
    envelope: { attack: 0.005, decay },
    gain,
    delay,
  };
}

function brush(
  hz: number,
  gain: number,
  delay: number,
  decay: number,
  attack = 0.006,
): Layer {
  return {
    source: { type: 'noise', color: 'pink' },
    filter: { type: 'bandpass', frequency: hz, resonance: 0.85 },
    envelope: { attack, decay },
    gain,
    delay,
  };
}

function key(hz: number): Layer[] {
  return [
    knock(hz),
    knock(hz * 2.4, 0.019, 0.002, 0.018),
    brush(2200, 0.115, 0, 0.032, 0.001),
  ];
}

function slide(direction: -1 | 1): Layer[] {
  return [
    { ...brush(1150, 0.21, 0, 0.095, 0.013), pan: -direction * 0.18 },
    { ...brush(2400, 0.14, 0.024, 0.07, 0.016), pan: direction * 0.18 },
    knock(direction > 0 ? 352 : 296, 0.047, 0.066),
  ];
}

// A short impact carries the gesture. The softer second note carries the result.
const noticeCues = {
  success: [
    knock(420, 0.041, 0, 0.042),
    brush(2200, 0.068, 0, 0.035, 0.002),
    note(587, 0.031, 0.006, 0.088),
    note(880, 0.027, 0.046, 0.115),
    note(1764, 0.004, 0.046, 0.032),
  ],
  error: [
    knock(405, 0.033, 0, 0.051),
    note(440, 0.026, 0, 0.086),
    brush(1020, 0.079, 0.058, 0.047),
    knock(316, 0.021, 0.059, 0.047),
    note(294, 0.024, 0.061, 0.117),
  ],
  info: [
    knock(452, 0.04, 0, 0.052),
    note(587, 0.023, 0.012, 0.09),
    brush(1500, 0.085, 0, 0.041, 0.002),
  ],
  action: [
    knock(557, 0.045, 0, 0.042),
    note(740, 0.025, 0.006, 0.08),
    brush(2520, 0.065, 0, 0.037, 0.002),
  ],
  dismiss: [
    brush(1650, 0.054, 0, 0.075, 0.009),
    brush(750, 0.09, 0.009, 0.083, 0.012),
    knock(310, 0.034, 0.005, 0.053),
    knock(212, 0.015, 0.045, 0.045),
  ],
} satisfies Record<string, Layer[]>;

export const cues = {
  ...noticeCues,
  hello: [knock(465, 0.034), note(784, 0.024, 0.014, 0.076)],
  giggle: [knock(523, 0.026), note(880, 0.021, 0.012, 0.085)],
  bloom: [
    knock(392, 0.031),
    note(659, 0.024, 0.012, 0.1),
    note(988, 0.021, 0.074, 0.14),
  ],
  enable: [
    knock(392),
    note(587, 0.047, 0.012, 0.108),
    note(880, 0.03, 0.058, 0.145),
  ],
  light: [
    knock(452),
    note(587, 0.039, 0.014, 0.128),
    note(1175, 0.019, 0.06, 0.158),
  ],
  dark: [
    knock(338),
    note(440, 0.041, 0.012, 0.145),
    note(294, 0.043, 0.048, 0.19),
  ],
  confirm: [
    knock(515),
    note(740, 0.045, 0.035, 0.106),
    note(1109, 0.015, 0.04, 0.072),
  ],
  open: key(536),
  close: key(344),
  select: key(468),
  tick: [knock(875, 0.028, 0, 0.023), knock(1490, 0.011, 0, 0.013)],
  home: [knock(394, 0.053), knock(784, 0.03, 0.016, 0.05)],
  next: slide(1),
  previous: slide(-1),
  peel: [
    brush(1750, 0.21, 0, 0.073),
    brush(3450, 0.18, 0.023, 0.081),
    knock(612, 0.032, 0.042),
  ],
  place: [knock(260, 0.052), brush(1070, 0.185, 0, 0.057, 0.002)],
  turn: [
    brush(840, 0.26, 0, 0.14, 0.023),
    brush(2750, 0.22, 0.038, 0.115, 0.02),
    knock(235, 0.055, 0.108),
  ],
  step: [knock(560, 0.042, 0, 0.036), knock(1120, 0.014, 0, 0.022)],
  draw: [
    brush(1800, 0.23, 0, 0.16),
    brush(3300, 0.19, 0.085, 0.1),
    knock(510, 0.054, 0.17),
  ],
  // The six roller strokes follow the pauses in the 1.12 s feed-up animation.
  print: [
    knock(255, 0.061, 0, 0.038),
    brush(3600, 0.22, 0.024, 0.092),
    ...[0.115, 0.208, 0.406, 0.58, 0.685, 0.855].flatMap(
      (delay, i): Layer[] => [
        {
          source: {
            type: 'triangle',
            frequency: { start: 330 + i * 12, end: 420 },
          },
          delay,
          envelope: { attack: 0.014, decay: 0.13 },
          gain: 0.029,
          lfo: { type: 'sine', frequency: 68, depth: 27, target: 'frequency' },
        },
        brush(1700, 0.15, delay, 0.15),
        brush(2400, 0.155, delay + 0.052, 0.073),
      ],
    ),
    knock(270, 0.055, 1.02),
    brush(2900, 0.155, 1.028, 0.046),
    knock(193, 0.058, 1.062, 0.055),
  ],
} satisfies Record<string, Layer[]>;

export type Cue = keyof typeof cues;
