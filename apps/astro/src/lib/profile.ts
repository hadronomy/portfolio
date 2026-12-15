import type { Status } from '~/lib/status';
import type { ProjectId } from '~/lib/work-projects';

const engineeringRole = 'Product Engineer / Full-Stack Engineer';

/**
 * Every fact the homepage states about Pablo, in one place. Sections read from
 * here rather than inlining copy, so correcting a date or a handle is one edit
 * and never leaves two sections disagreeing.
 */

export const profile = {
  name: 'Pablo Hernández',
  role: engineeringRole,
  /** Year the "10+ years" of building started, shown as EST. in the header. */
  established: 2003,
  location: 'Canary Islands, Spain',
  /** Santa Cruz de Tenerife, for the footer's current conditions. */
  coordinates: { latitude: 28.4636, longitude: -16.2518 },
  email: 'pablo@hadronomy.com',
  /**
   * What the dot on the avatar claims.
   *
   * A statement about Pablo rather than a label, so it is owned here rather
   * than buried in a component — and one of a closed set rather than free
   * text, so it cannot claim something the dot has no way to look like. What
   * each one says and how it appears is in `~/lib/status`.
   */
  status: 'available' satisfies Status,
  intro: [
    'I build web applications, product interfaces, and the systems behind them, with a particular interest in agentic AI. Most of my work is open source.',
    'Based in the Canary Islands, Spain, I am available for projects with teams across Europe.',
  ],
} as const;

export const engineeringExperience = {
  role: engineeringRole,
  engagement: 'Independent',
  description:
    'Design and build software across product interfaces, APIs, AI retrieval, language tooling, and device infrastructure.',
  highlights: [
    "Build Canary's Spanish-law retrieval pipeline with BOE document parsing, temporal fragments, and vector embeddings.",
    "Develop Inari's local-first device platform with managed enrollment, offline operation, and a Rust controller.",
    'Create RAM language tooling and emulation, and implement vehicle-routing algorithms with transshipment in VRPT-SWTS.',
    'Build signature and movie recommendation tools. Mentor peer developers in software architecture.',
  ],
} as const;

export const engineeringSkills = [
  {
    id: 'development',
    label: 'Development',
    items: [
      'TypeScript',
      'JavaScript',
      'React',
      'Rust',
      'Python',
      'C++',
      'Node.js',
      'Next.js',
      'Go',
      'Zig',
      'WebAssembly',
      'HTML',
      'CSS',
      'Astro',
      'Tailwind CSS',
      'Three.js',
      'Axum',
      'Leptos',
    ],
  },
  {
    id: 'tools',
    label: 'Tools & infrastructure',
    items: [
      'Docker',
      'PostgreSQL',
      'Git',
      'Linux',
      'Kubernetes',
      'Prisma',
      'Vite',
      'Tauri',
      'SurrealDB',
      'Temporal',
      'Zenoh',
    ],
  },
] as const satisfies readonly {
  id: string;
  label: string;
  items: readonly string[];
}[];

const github = 'https://github.com/hadronomy';

export type ExperienceLink =
  | { project: ProjectId }
  | {
      name: string;
      url: string;
      mark: 'ull' | 'github';
      preview: string;
    };

type ExperienceEntry = {
  since?: number;
  branch?: boolean;
  role: string;
  description: readonly (string | ExperienceLink)[];
};

export const experience: readonly ExperienceEntry[] = [
  {
    role: 'Independent product engineer',
    description: [
      'I started working independently before university. Today I build',
      { project: 'canary' },
      'for legal research and',
      { project: 'inari' },
      'for devices that work offline.',
    ],
  },
  {
    since: 2021,
    branch: true,
    role: 'B.S. in Computer Engineering',
    description: [
      'I’ve led student teams at',
      {
        name: 'Universidad de La Laguna',
        mark: 'ull',
        url: 'https://www.ull.es',
        preview: '/previews/ull.webp',
      },
      'and competed in programming contests.',
    ],
  },
  {
    since: 2014,
    role: 'Open source',
    description: [
      'My work on',
      {
        name: 'GitHub',
        mark: 'github',
        url: github,
        preview: '/previews/github.webp',
      },
      'includes animated signatures, a RAM emulator and route planning software.',
    ],
  },
];

/**
 * Ten marks, not twenty-four — the row is a signal, not an inventory. The
 * design shows real brand colour here, so these are the multicolour sets
 * rather than the monochrome `simple-icons` variants.
 */
export const stack = [
  { name: 'TypeScript', icon: 'logos:typescript-icon' },
  { name: 'Rust', icon: 'material-icon-theme:rust' },
  { name: 'React', icon: 'logos:react' },
  { name: 'Astro', icon: 'logos:astro-icon' },
  { name: 'Node.js', icon: 'logos:nodejs-icon' },
  { name: 'Go', icon: 'logos:go' },
  { name: 'Zig', icon: 'material-icon-theme:zig' },
  { name: 'Docker', icon: 'logos:docker-icon' },
  { name: 'Linux', icon: 'logos:linux-tux' },
  { name: 'PostgreSQL', icon: 'logos:postgresql' },
] as const;

export type Social = {
  label: string;
  handle: string;
  href: string;
  icon: string;
  /**
   * Set when the brand mark is the brand name, as X's is.
   *
   * The row prints the label beside the mark, which for X puts the glyph next
   * to a letter drawn the same way — the only row in the list that says its
   * name twice. Where this is set the label is kept for screen readers and the
   * mark speaks for itself. The icon column does not move, so the list keeps
   * its rhythm.
   */
  markIsName?: boolean;
};

/**
 * Where to find Pablo, minus email.
 *
 * `CopyShortcut` puts the address one key away from anywhere on the site, so a
 * row here would be a second, slower route to something the page already
 * offers. The address itself stays on `profile`.
 *
 * X leads because it is the one row the mark alone names. Between two labelled
 * rows its empty label column reads as a gap; at the top it reads as a choice.
 */
export const socials: Social[] = [
  {
    label: 'X',
    handle: '@hadronomy',
    href: 'https://x.com/hadronomy',
    icon: 'simple-icons:x',
    markIsName: true,
  },
  {
    label: 'GitHub',
    handle: '@hadronomy',
    href: github,
    icon: 'simple-icons:github',
  },
  {
    label: 'LinkedIn',
    handle: '/in/hadronomy',
    href: 'https://linkedin.com/in/hadronomy',
    icon: 'simple-icons:linkedin',
  },
];
