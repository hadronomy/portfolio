import {
  IconExternalLink,
  IconX,
  IconZoomIn,
  IconZoomOut,
} from '@tabler/icons-react';
import { useLayoutEffect, useRef, useState } from 'react';
import { IconButton } from '~/components/react/IconButton';
import WorkImage from '~/components/react/work/WorkImage';
import type { ScanSource, Scans, View } from '~/lib/boe';
import { play } from '~/lib/sound';
import '~/components/react/work/examples/gazette.css';

function Scan({
  edition,
  reader = false,
}: {
  edition: ScanSource;
  reader?: boolean;
}) {
  return (
    <span className="boe-scan" data-year={edition.year}>
      <WorkImage
        image={edition.image}
        priority={reader}
        sizes={reader ? `${edition.image.width}px` : 'min(61vw, 304px)'}
        alt={`Boletín Oficial del Estado, ${edition.year}, page ${edition.page}. Article 13.2 is highlighted.`}
      />
    </span>
  );
}

function Reader({
  edition,
  dismiss,
}: {
  edition: ScanSource;
  dismiss: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(false);
  useLayoutEffect(() => {
    dialog.current?.showModal();
  }, []);
  useLayoutEffect(() => {
    const box = viewport.current;
    if (!box) return;
    // On narrow screens the amended paragraph spans more than one screen.
    // Center the added words “y pasivo” instead of the full column.
    const x =
      edition.year === 1992 && box.clientWidth < box.scrollWidth * 0.67
        ? 0.69
        : edition.x;
    box.scrollLeft = box.scrollWidth * x - box.clientWidth / 2;
    box.scrollTop = box.scrollHeight * edition.y - box.clientHeight / 2;
  }, [edition, zoom]);
  const ZoomIcon = zoom ? IconZoomOut : IconZoomIn;
  return (
    <dialog
      className="boe-reader"
      ref={dialog}
      aria-label={`BOE, page ${edition.page}`}
      onClose={dismiss}
      closedby="any"
    >
      <div className="boe-tools">
        <a href={edition.pdf}>
          BOE p. {edition.page}
          <IconExternalLink size={16} aria-hidden="true" />
        </a>
        <IconButton
          inDialog
          onClick={() => {
            setZoom(!zoom);
            play(zoom ? 'close' : 'open');
          }}
          label={zoom ? 'Fit page' : 'Zoom to Article 13.2'}
        >
          <ZoomIcon size={20} stroke={1.8} aria-hidden="true" />
        </IconButton>
        <IconButton
          inDialog
          label="Close page"
          onClick={() => dialog.current?.close()}
        >
          <IconX size={18} stroke={2} aria-hidden="true" />
        </IconButton>
      </div>
      <div className="boe-viewport" data-zoom={zoom} ref={viewport}>
        <Scan edition={edition} reader />
      </div>
    </dialog>
  );
}

export default function Gazette({ view, scans }: { view: View; scans: Scans }) {
  const [opened, setOpened] = useState<ScanSource | null>(null);
  return (
    <>
      <div className="boe-pages" data-view={view}>
        {scans.map((edition) => (
          <button
            type="button"
            key={edition.year}
            inert={view !== 'compare' && edition.year !== view}
            aria-label={`Enlarge BOE page ${edition.page} from ${edition.year}`}
            aria-haspopup="dialog"
            onClick={(event) => {
              const source = edition.image;
              const thumb = event.currentTarget.querySelector('img');
              const preview = thumb?.naturalWidth
                ? thumb.currentSrc
                : source.preview;
              play('turn');
              setOpened({ ...edition, image: { ...source, preview } });
            }}
          >
            <Scan edition={edition} />
          </button>
        ))}
      </div>
      {opened && <Reader edition={opened} dismiss={() => setOpened(null)} />}
    </>
  );
}
