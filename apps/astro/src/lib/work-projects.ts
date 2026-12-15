import type { WorkProject } from '~/lib/work';

export const workProjects = [
  {
    id: 'canary',
    title: 'Canary',
    category: 'AI systems',
    summary:
      'An agentic legal assistant for Spanish law. It parses BOE documents into navigable temporal fragments and retrieves them with poly-vector matryoshka embeddings.',
    year: '2026',
    caption: 'Find the version of a Spanish law that applied on a given date.',
    cover: {
      src: '/work/canary.webp',
      film: '/work/canary.mp4',
      still: '/work/canary-still.webp',
      alt: 'The Canary title on rippling green pages gives way to the animated homepage.',
      width: 1440,
      height: 810,
    },
    href: '/work/canary/',
    sourceUrl: 'https://github.com/hadronomy/canary',
  },
  {
    id: 'inari',
    title: 'Inari',
    category: 'Edge infrastructure',
    summary:
      'A private control plane for the hardware software still has to touch. Printers, scales, and scanners get managed enrollment and a local API that keeps working when the controller does not.',
    year: '2026',
    caption: 'Keep printers, scales, and scanners running offline.',
    cover: {
      src: '/work/inari.webp',
      film: '/work/inari.mp4',
      still: '/work/inari-still.webp',
      alt: 'Rows of vermilion gates frame the Inari mark.',
      width: 1440,
      height: 810,
    },
    href: '/work/inari/',
    sourceUrl: 'https://github.com/hadronomy/inari',
  },
  {
    id: 'ram',
    title: 'RAM',
    category: 'Languages & runtimes',
    summary:
      'A language and emulator for the Random Access Machine. Write a program, step the machine, and follow each instruction as it moves a value into a register.',
    year: '2025',
    caption: 'Watch a Random Access Machine add two numbers step by step.',
    cover: {
      src: '/work/ram.webp',
      film: '/work/ram.mp4',
      still: '/work/ram-still.webp',
      alt: 'An amber dot display spells RAM. The example program adds 13 and 21 and prints 34.',
      width: 1440,
      height: 810,
    },
    href: '/work/ram/',
    sourceUrl: 'https://github.com/hadronomy/ram',
  },
  {
    id: 'vrpt-swts',
    title: 'VRPT-SWTS',
    category: 'Algorithms',
    summary:
      'A solver for waste collection routes with transshipment. Collection tours feed transfer stations, and transport vehicles carry the load on to the landfill.',
    year: '2025',
    caption: 'Route waste through transfer stations to landfills.',
    cover: {
      src: '/work/routes.webp',
      film: '/work/routes.mp4',
      still: '/work/routes-still.webp',
      alt: 'A red collection route crosses a relief map and ends at a transfer station.',
      width: 1440,
      height: 810,
    },
    href: '/work/vrpt-swts/',
    sourceUrl: 'https://github.com/hadronomy/VRPT-SWTS',
  },
] as const satisfies readonly WorkProject[];

export type ProjectId = (typeof workProjects)[number]['id'];
