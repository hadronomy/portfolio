import type { WorkImage } from '~/lib/work';
export const editions = [
  {
    year: 1978,
    page: 29316,
    pdf: 'https://www.boe.es/boe/dias/1978/12/29/pdfs/A29313-29424.pdf#page=4',
    x: 0.73,
    y: 0.402,
  },
  {
    year: 1992,
    page: 29909,
    pdf: 'https://www.boe.es/boe/dias/1992/08/28/pdfs/A29905-29936.pdf#page=5',
    x: 0.54,
    y: 0.322,
  },
] as const;
export type Edition = (typeof editions)[number];
type Scan<T extends Edition> = T & { image: WorkImage };
export type Scans = readonly [
  Scan<(typeof editions)[0]>,
  Scan<(typeof editions)[1]>,
];
export type ScanSource = Scans[number];
export type View = Edition['year'] | 'compare';
