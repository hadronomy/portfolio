export const pens = {
  sky: { ink: '#75b6ff', text: '#205bad', paper: '#aed5ff' },
  lagoon: { ink: '#65d7ef', text: '#00667c', paper: '#9bedfa' },
  mint: { ink: '#68e6bd', text: '#006950', paper: '#9bf5d7' },
  sage: { ink: '#b8e686', text: '#426915', paper: '#cdf5a1' },
  lemon: { ink: '#f6eb74', text: '#766200', paper: '#fff68c' },
  poppy: { ink: '#ff898f', text: '#b1253f', paper: '#ffbabc' },
  rose: { ink: '#ff8fc4', text: '#af2068', paper: '#ffb3d8' },
  mist: { ink: '#b1c2d9', text: '#425f7d', paper: '#d5e0f6' },
};

export type Pen = keyof typeof pens;
export type Stroke =
  | 'highlight'
  | 'wash'
  | 'low'
  | 'underline'
  | 'circle'
  | 'text';

// The browser paints one copy per line. The two passes stay in register
// when the text reflows, including before the web font arrives.
const shapes = {
  highlight: `<path opacity=".92" d="M3 4Q28 2 72 3T141 2L195 2Q200 1 199 5L197 25L195 27L172 26Q89 26 65 27L2 28Q0 28 1 24Z"/>
    <path opacity=".4" d="M4 2Q70 4 120 2L197 1L196 25L123 25Q69 29 1 26Z"/>
    <path opacity=".52" d="M1 22Q91 26 198 21L197 26L91 27L2 28Z"/>
    <path opacity=".5" d="M3 3L6 3L4 27L0 28ZM195 3L199 2L197 26L194 26Z"/>
    <path opacity=".45" d="M8 28Q92 25 148 28L33 29ZM67 1L107 2 189 0Z"/>`,
  low: `<path d="M3 14Q80 13 182 6L198 8L196 22Q134 21 5 26L0 24Z"/>
    <path opacity=".7" d="M3 18Q118 7 200 11L197 16Q65 22 2 23ZM8 27Q112 20 189 24L165 26Z"/>`,
  underline: `<path d="M1 21Q59 6 191 5C202 4 203 11 194 12Q95 10 3 28C0 28 -1 24 1 21Z"/>
    <path d="M46 24Q95 14 162 16C173 17 166 20 157 20Q97 19 47 28Z" opacity=".85"/>`,
  circle: `<g fill="none" stroke="currentColor" stroke-linecap="round">
    <path vector-effect="non-scaling-stroke" stroke-width="1.7" d="M146 3C67 -1 3 5 3 16C4 31 157 31 191 20C224 8 130 0 74 4"/>
    <path vector-effect="non-scaling-stroke" stroke-width=".8" opacity=".75" d="M139 2.8C37 0 -19 11 13 21C48 32 173 29 194 18"/>
    </g>`,
};

export function penColor(pen: Pen) {
  if (!Object.hasOwn(pens, pen)) {
    throw new Error(
      `Unknown ink "${pen}". Choose ${Object.keys(pens).join(', ')}.`,
    );
  }
  const { ink, text } = pens[pen];
  return `light-dark(${text}, ${ink})`;
}

export const writingPalette = {
  '--ink-sky': penColor('sky'),
  '--ink-rose': penColor('rose'),
  '--ink-lemon': penColor('lemon'),
};

export function inkStyle(pen: Pen, stroke: Stroke = 'text') {
  const style = { '--pen': penColor(pen) };
  if (stroke === 'text') return style;
  const shape = stroke === 'wash' ? 'highlight' : stroke;
  if (!Object.hasOwn(shapes, shape))
    throw new Error(`Unknown stroke "${stroke}" in Ink.`);
  const { ink, text, paper } = pens[pen];
  // Thin pen lines need more pigment on white paper than a broad wash.
  const pigment =
    stroke === 'circle' || stroke === 'underline'
      ? `light-dark(color-mix(in srgb, ${text} 55%, ${ink}), ${ink})`
      : stroke === 'highlight'
        ? paper
        : ink;
  // Apply opacity to the whole stroke so overlapping passes keep white type legible.
  const opacity = stroke === 'wash' ? 0.38 : stroke === 'low' ? 0.44 : 1;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 30" preserveAspectRatio="none" style="color-scheme:light dark;color:${pigment}" fill="currentColor"><g opacity="${opacity}">${shapes[shape]}</g></svg>`;
  return {
    ...style,
    '--stroke': `url("data:image/svg+xml,${encodeURIComponent(svg)}")`,
  };
}
