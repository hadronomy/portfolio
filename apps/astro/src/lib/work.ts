export interface WorkProject {
  readonly id: string;
  readonly title: string;
  readonly category: string;
  readonly caption: string;
  readonly summary: string;
  readonly year: string;
  readonly cover: {
    readonly src: string;
    readonly alt: string;
    readonly width: number;
    readonly height: number;
    readonly film: string;
    readonly still: string;
  };
  readonly href: `/${string}` | `https://${string}`;
  readonly sourceUrl: `https://${string}`;
}

export type WorkImage = {
  width: number;
  height: number;
  src: string;
  srcSet: string;
  preview: string;
};

export type Film = {
  title: string;
  id: string;
  alt: string;
  src: string;
  poster: WorkImage;
};

export type GalleryProject = Film &
  Pick<WorkProject, 'caption' | 'href'> & {
    print: WorkImage;
  };
