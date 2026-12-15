import {
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
} from '@tabler/icons-react';
import { type PointerEvent, useEffect, useRef, useState } from 'react';
import WorkImage from '~/components/react/work/WorkImage';
import '~/components/react/work/work.css';
import { play } from '~/lib/sound';
import type { Film } from '~/lib/work';

function usePlayback() {
  // Astro swaps in inert HTML on navigation. Mount the muted player only
  // after the browser reports its motion preference, preserving the SSR poster.
  const [playing, setPlaying] = useState<boolean | null>(null);
  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setPlaying(!motion.matches);
    update();
    motion.addEventListener('change', update);
    return () => motion.removeEventListener('change', update);
  }, []);

  return [playing, setPlaying] as const;
}

function FilmFrame({
  project,
  selected,
  active,
  play,
  standalone,
  setPlaying,
}: {
  project: Film;
  selected: boolean;
  active: boolean;
  play: boolean | null;
  standalone: boolean;
  setPlaying: (playing: boolean) => void;
}) {
  const { src, poster } = project;
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const film = video.current;
    if (!film || !active || !play) return;
    let current = true;
    if (!film.hasAttribute('src')) film.src = src;
    const reveal = () => {
      if (current) film.dataset.ready = 'true';
    };
    const frame = film.dataset.ready
      ? undefined
      : film.requestVideoFrameCallback?.(reveal);
    film
      .play()
      .then(() => {
        if (frame === undefined) reveal();
      })
      .catch(() => {
        if (current) setPlaying(false);
      });
    return () => {
      current = false;
      if (typeof frame === 'number') film.cancelVideoFrameCallback(frame);
      film.pause();
      // Keep paused frames, but cancel transfers for prints skipped mid-load.
      if (!film.dataset.ready) {
        film.removeAttribute('src');
        film.load();
      }
    };
  }, [active, play, src, setPlaying]);

  return (
    <span className="work-frame" data-selected={selected}>
      {play !== null && (
        <video
          ref={video}
          muted
          inert
          playsInline
          loop
          preload="none"
          disablePictureInPicture
          onError={(event) => {
            delete event.currentTarget.dataset.ready;
            if (selected) setPlaying(false);
          }}
        />
      )}
      <WorkImage
        load={standalone || active}
        image={poster}
        sizes={
          standalone
            ? 'min(100vw - 64px, 666px)'
            : 'min(100vw - 44px, 79vw + 28px, 704px)'
        }
        priority
      />
    </span>
  );
}

export default function FilmPlayer({
  projects,
  index,
  browse,
}: {
  projects: readonly Film[];
  index: number;
  browse?: (delta: number) => void;
}) {
  const [playing, setPlaying] = usePlayback();
  const screen = useRef<HTMLButtonElement>(null);
  const [visible, setVisible] = useState(false);
  const start = useRef<{ x: number; y: number; at: number } | null>(null);
  const swiped = useRef(false);
  const project = projects[index];

  useEffect(() => {
    let inView = false;
    const sync = () => setVisible(inView && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      sync();
    });
    if (screen.current) observer.observe(screen.current);
    document.addEventListener('visibilitychange', sync);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', sync);
    };
  }, []);

  function release() {
    start.current = null;
    screen.current?.style.removeProperty('translate');
    screen.current?.removeAttribute('data-dragging');
  }

  function begin(event: PointerEvent<HTMLButtonElement>) {
    if (!event.isPrimary || event.button !== 0) {
      release();
      return;
    }
    swiped.current = false;
    start.current = { x: event.clientX, y: event.clientY, at: event.timeStamp };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function move(event: PointerEvent<HTMLButtonElement>) {
    const from = start.current;
    if (!from || !event.isPrimary) return;
    const dx = event.clientX - from.x;
    if (Math.abs(dx) < 6 && !swiped.current) return;
    swiped.current = true;
    const element = event.currentTarget;
    element.setAttribute('data-dragging', '');
    element.style.translate = `${15 * Math.tanh(dx / 100)}px`;
  }

  function finish(event: PointerEvent<HTMLButtonElement>) {
    const from = start.current;
    release();
    if (!from || !event.isPrimary) return;
    const dx = event.clientX - from.x;
    const dy = event.clientY - from.y;
    const speed = Math.abs(dx) / Math.max(1, event.timeStamp - from.at);
    swiped.current ||= Math.hypot(dx, dy) > 8;
    if (
      Math.abs(dx) > Math.abs(dy) * 1.3 &&
      (Math.abs(dx) > 44 || (Math.abs(dx) > 12 && speed > 0.3))
    )
      browse?.(dx < 0 ? 1 : -1);
  }
  const action = playing ? 'Pause' : 'Play';
  return (
    <button
      type="button"
      className="work-screen"
      data-film={project.id}
      ref={screen}
      aria-label={`${action} ${project.title} film`}
      aria-description={project.alt}
      onPointerDown={browse && begin}
      onPointerMove={browse && move}
      onPointerUp={browse && finish}
      onLostPointerCapture={release}
      onPointerCancel={release}
      onClick={(event) => {
        if (event.detail && swiped.current) return;
        play(playing ? 'close' : 'open');
        setPlaying(!playing);
      }}
    >
      {projects.map((item, i) => (
        <FilmFrame
          key={item.id}
          project={item}
          standalone={!browse}
          selected={i === index}
          active={visible && i === index}
          play={playing}
          setPlaying={setPlaying}
        />
      ))}
      <span
        className="film-indicator"
        data-playing={playing ?? false}
        aria-hidden="true"
      >
        <IconPlayerPlayFilled size={20} />
        <IconPlayerPauseFilled size={20} />
      </span>
    </button>
  );
}
