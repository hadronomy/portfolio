import '~/styles/index-row.css';
import { IconArrowLeft, IconArrowRight } from '@tabler/icons-react';
import {
  type KeyboardEvent,
  type ReactNode,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import FilmPlayer from '~/components/react/work/FilmPlayer';
import WorkImage from '~/components/react/work/WorkImage';
import { play } from '~/lib/sound';
import type { GalleryProject } from '~/lib/work';
import { rememberProject, savedProject } from '~/lib/work-selection';

const number = (value: number) => String(value).padStart(2, '0');

export default function WorkGallery({
  projects,
  terrain,
}: {
  projects: readonly GalleryProject[];
  terrain?: ReactNode;
}) {
  const [{ id, direction, keyboard }, setSelection] = useState({
    id: projects[0]?.id,
    direction: 1,
    keyboard: false,
  });
  const index = Math.max(
    0,
    projects.findIndex((project) => project.id === id),
  );
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);
  const project = projects[index];

  useLayoutEffect(() => {
    const saved = savedProject();
    if (saved) setSelection({ id: saved, direction: 1, keyboard: true });
  }, []);
  if (!project) return null;

  function choose(i: number, instant = false) {
    const next = (i + projects.length) % projects.length;
    if (next === index) return index;
    play(i < index ? 'previous' : 'next');
    const id = projects[next].id;
    setSelection({ id, direction: i < index ? -1 : 1, keyboard: instant });
    rememberProject(id);
    return next;
  }
  function navigate(event: KeyboardEvent) {
    if (event.metaKey || event.altKey || event.ctrlKey) return;
    const next = new Map([
      ['ArrowLeft', index - 1],
      ['ArrowRight', index + 1],
      ['Home', 0],
      ['End', projects.length - 1],
    ]).get(event.key);
    if (next === undefined) return;
    event.preventDefault();
    const selected = choose(next, true);
    if (buttons.current.some((button) => button === event.target))
      buttons.current[selected]?.focus();
  }

  return (
    <fieldset
      className="work-gallery"
      aria-label="Project films"
      data-keyboard={keyboard}
      onKeyDown={navigate}
    >
      <h2 className="work-heading type-overline mx-auto w-full max-w-content px-4">
        Selected work
      </h2>
      <div className="work-stage">
        <div className="work-ground">
          <div
            style={{ transform: `translate(${index * -12}px, ${index * 5}px)` }}
          >
            {terrain}
          </div>
        </div>
        <div className="work-reel" data-project={index}>
          <FilmPlayer
            projects={projects}
            index={index}
            browse={(delta) => choose(index + delta)}
          />
          <div className="work-stills">
            {projects.map(({ title, id, print }, i) => (
              <button
                type="button"
                key={id}
                ref={(node) => {
                  buttons.current[i] = node;
                }}
                aria-label={title}
                aria-pressed={i === index}
                onClick={(e) => choose(i, e.detail === 0)}
              >
                <WorkImage image={print} sizes="min(18vw, 140px)" />
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="@container mx-auto w-full max-w-content px-4">
        <div className="work-info index-row" data-direction={direction}>
          <span className="work-count" aria-hidden="true">
            {number(index + 1)} / {number(projects.length)}
          </span>

          <a href={project.href} aria-label={`View project: ${project.title}`}>
            <div className="work-captions">
              {projects.map((item, i) => (
                <div key={item.id} aria-hidden={i !== index}>
                  <h3>{item.title}</h3>
                  <p>{item.caption}</p>
                </div>
              ))}
            </div>
            <span className="work-link">View project</span>
          </a>
          <div className="work-controls">
            <button
              type="button"
              aria-label="Previous project"
              onClick={(e) => choose(index - 1, e.detail === 0)}
            >
              <IconArrowLeft size={22} stroke={1.8} aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Next project"
              onClick={(e) => choose(index + 1, e.detail === 0)}
            >
              <IconArrowRight size={22} stroke={1.8} aria-hidden="true" />
            </button>
          </div>
          <span className="sr-only" aria-live="polite" aria-atomic="true">
            {project.title}, {index + 1} of {projects.length}. {project.caption}
          </span>
        </div>
      </div>
    </fieldset>
  );
}
