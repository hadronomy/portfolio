import { IconExternalLink } from '@tabler/icons-react';
import { useState } from 'react';
import { SoundToggle } from '~/components/react/SoundToggle';
import { Example } from '~/components/react/work/Controls';
import Gazette from '~/components/react/work/examples/Gazette';
import type { Edition, Scans, View } from '~/lib/boe';
import { play } from '~/lib/sound';

const views = [
  {
    id: 1978,
    label: '27 Aug',
    note: 'The original wording still applies on 27 August.',
  },
  {
    id: 1992,
    label: '28 Aug',
    note: 'The amendment takes effect on 28 August.',
  },
  {
    id: 'compare',
    label: 'Compare',
    note: '“Y pasivo” adds the right to stand for election.',
  },
] as const;

function Excerpt({ source }: { source: Edition }) {
  return (
    <>
      <div className="law-source">
        <span>Art. 13.2, {source.year}</span>
        <a href={source.pdf}>
          BOE p. {source.page} <IconExternalLink size={14} aria-hidden="true" />
        </a>
      </div>
      <blockquote>
        … para el derecho de sufragio activo
        {source.year === 1992 && (
          <>
            {' '}
            <mark>y pasivo</mark>
          </>
        )}{' '}
        en las elecciones municipales.
      </blockquote>
    </>
  );
}

export default function Provision({ scans }: { scans: Scans }) {
  const [original, amendment] = scans;
  const [view, setView] = useState<View>(original.year);
  return (
    <Example>
      <div className="law-document">
        <Gazette view={view} scans={scans} />
        <div className="law-sheet" lang="es">
          <div className="law-row">
            <div inert={view === 1992}>
              <Excerpt source={original} />
            </div>
            <div inert={view !== 1992}>
              <Excerpt source={amendment} />
            </div>
          </div>
          <div className="law-row">
            {[
              '… for the right to vote in municipal elections.',
              '… for the right to vote and stand for office in municipal elections.',
            ].map((text, i) => (
              <div key={text} inert={view !== scans[i].year} lang="en">
                <div className="law-source">English translation</div>
                <div className="translation">{text}</div>
              </div>
            ))}
            <div inert={view !== 'compare'}>
              <Excerpt source={amendment} />
            </div>
          </div>
        </div>
      </div>
      <div className="demo-actions law-actions">
        <div className="dates" data-view={view}>
          {views.map(({ id, label }) => (
            <button
              type="button"
              key={label}
              aria-pressed={id === view}
              aria-label={id === 'compare' ? label : `${label} 1992`}
              onClick={() => {
                if (view === id) return;
                setView(id);
                play('turn');
              }}
            >
              {label}
              {id !== 'compare' && <span> 1992</span>}
            </button>
          ))}
        </div>
        <SoundToggle />
      </div>
      <p className="law-note demo-note" aria-live="polite" aria-atomic="true">
        {views.map(({ id, label, note }) => (
          <span key={label} aria-hidden={id !== view}>
            {note}
          </span>
        ))}
      </p>
    </Example>
  );
}
