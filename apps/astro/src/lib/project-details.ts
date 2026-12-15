import type { ProjectId } from '~/lib/work-projects';

type ProjectDetails = {
  subtitle: string;
  description: string;
  lead: string;
  sections: readonly { title: string; text: string }[];
};

export const projectDetails = {
  canary: {
    subtitle: 'Legal retrieval for Spanish law',
    description:
      'Canary searches Spanish law by date. It keeps each provision with its citation, surrounding text and amendments.',
    lead: 'A search engine for Spanish law that keeps each provision tied to its date and context.',
    sections: [
      {
        title: 'The date changes the answer',
        text: 'In 1992, Spain added two words to Article 13.2 of its Constitution. Choose a date to see which version applied. Open a scan to read the original page.',
      },
      {
        title: 'From a phrase to a provision',
        text: 'Canary reads the structure of each document in Spain’s official gazette, the BOE. It records where a passage belongs, when it applied and which later provisions changed it. A match can then lead back to the full article and its amendments.',
      },
      {
        title: 'How the search works',
        text: 'Small vectors find candidate passages. Larger vectors rank those matches before Canary gathers the surrounding text. Rust handles parsing and retrieval. The web and terminal clients use TypeScript.',
      },
    ],
  },
  inari: {
    subtitle: 'Local-first device infrastructure',
    description:
      'Inari connects printers, scales, and scanners to business software through a local API. A Rust Controller manages devices across sites.',
    lead: 'A local connection between business software and the hardware on the counter.',
    sections: [
      {
        title: 'A receipt takes the short route',
        text: 'The till and the printer can sit a few feet apart. Sending a print job through a remote server puts an internet connection between them. Inari lets the till send the job straight to a local Agent.',
      },
      {
        title: 'What stays on site',
        text: 'The Agent runs beside the hardware. It handles drivers, queues and retries for printers, scales and scanners. Applications like Odoo use the same local API for each Device. Staff can check the hardware in Device Center.',
      },
      {
        title: 'One Controller across sites',
        text: 'The Controller manages enrollment, policy and audit records. It connects to Agents through Zenoh and stores its state in PostgreSQL. Inari is in alpha, so its protocol and storage format can still change.',
      },
    ],
  },
  ram: {
    subtitle: 'A language and emulator for the Random Access Machine',
    description:
      'RAM pairs a programming language with a Random Access Machine emulator. Follow a program one instruction at a time.',
    lead: 'A language and emulator for the Random Access Machine.',
    sections: [
      {
        title: 'Follow a running sum',
        text: 'The program adds numbers until it reads a zero. Change the inputs and press Run, or use Step to follow each instruction. Click a line to jump to the next time it runs.',
      },
      {
        title: 'A register for the result',
        text: 'Each new input replaces the value in R0, the accumulator. The program adds the previous sum to R0 and saves the result in a separate register. That keeps the running total safe when the next input arrives.',
      },
      {
        title: 'Try it in a terminal',
        text: 'Install @ramlang/cli and run ram init sums. It creates the program in the film. Use ram run sums --input "13 21 0" to print 34.',
      },
    ],
  },
  'vrpt-swts': {
    subtitle: 'Vehicle routing with transfer stations',
    description:
      'VRPT-SWTS plans waste collection and transport routes through transfer stations. It compares search algorithms on the same set of stops.',
    lead: 'A route planner for two fleets that meet at a transfer station.',
    sections: [
      {
        title: 'Where two routes meet',
        text: 'Small trucks collect waste on city streets. Larger trucks carry it from a transfer station to a landfill. The second fleet depends on when the first arrives and how much it brings.',
      },
      {
        title: 'Which route costs less?',
        text: 'A shorter route can still require an extra truck. The solver first tries to reduce the number of collection vehicles. Each route must fit the truck’s capacity and time limit, and each delivery must fit the transport schedule.',
      },
      {
        title: 'Compare the searches',
        text: 'The command line can run greedy construction, GRASP, multi-start search and variable neighborhood search on the same stops. It can also check a proposed solution and draw the routes for inspection.',
      },
    ],
  },
} as const satisfies Record<ProjectId, ProjectDetails>;
