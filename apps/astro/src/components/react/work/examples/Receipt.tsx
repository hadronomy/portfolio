import { IconPrinter } from '@tabler/icons-react';
import {
  type CSSProperties,
  type MouseEvent,
  useEffect,
  useReducer,
} from 'react';
import '~/components/react/work/examples/receipt.css';
import { SoundToggle } from '~/components/react/SoundToggle';
import { ActionButton, Example } from '~/components/react/work/Controls';
import { initialPrinter, printer, type Ticket } from '~/lib/receipt-printer';
import { play } from '~/lib/sound';

const feedDuration = 1120;
const motionAllowed = () =>
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function PrinterSwitch({
  label,
  children,
  checked,
  disabled,
  onClick,
}: {
  label: string;
  children: string;
  checked: boolean;
  disabled?: boolean;
  onClick: (event: MouseEvent<HTMLButtonElement>) => void;
}) {
  return (
    <button
      type="button"
      className="connection"
      role="switch"
      aria-label={label}
      aria-checked={checked}
      disabled={disabled}
      onClick={onClick}
    >
      <span className="rocker" /> {children}
    </button>
  );
}

function Slip({ job }: { job: Ticket }) {
  return (
    <div className="slip">
      <svg width="26" height="26" viewBox="0 0 48 48" aria-hidden="true">
        <path
          fill="currentColor"
          d="M4 9H11L16 3L20 9H28L32 3L37 9H44V15H4V9ZM8 18H40V23H8V18ZM11 23H18L16 43H8L11 23ZM30 23H37L40 43H32L30 23Z"
        />
      </svg>
      <b>Inari</b>
      <span>TEST RECEIPT #{String(job.number).padStart(3, '0')}</span>
      <dl>
        <div>
          <dt>Controller</dt>
          <dd>{job.online ? 'Online' : 'Offline'}</dd>
        </div>
        <div>
          <dt>Agent</dt>
          <dd>Local</dd>
        </div>
        <div>
          <dt>Job</dt>
          <dd>Printed</dd>
        </div>
      </dl>
      <div
        className="barcode"
        style={{ backgroundPositionX: job.number * 7 }}
      />
      {!job.online && <span className="local-stamp">Local</span>}
    </div>
  );
}

export default function Receipt() {
  const [{ online, phase, pending, tickets }, dispatch] = useReducer(
    printer,
    initialPrinter,
  );
  const paper = phase !== 'empty';
  const collected = phase === 'collected' || !paper;
  const printing = phase === 'printing';
  const job = tickets[0];

  useEffect(() => {
    if (printing) play('print');
  }, [job.number, printing]);

  useEffect(() => {
    if (!printing) return;
    const timer = window.setTimeout(() => {
      dispatch({
        type: 'finished',
        number: job.number,
        animate: motionAllowed(),
      });
    }, feedDuration);
    return () => window.clearTimeout(timer);
  }, [printing, job.number]);

  function status() {
    if (!paper && pending)
      return `${pending} ${pending === 1 ? 'job' : 'jobs'} queued. Load paper to print.`;
    if (!paper) return 'Print without paper to queue a job.';
    if (printing)
      return pending
        ? `Printing receipt #${job.number}. ${pending} queued.`
        : `Printing receipt #${job.number} locally.`;
    if (job.online !== online)
      return online
        ? 'Controller online. Print to test the connection.'
        : 'Controller offline. Try printing now.';
    if (collected) return 'Ready for another receipt.';
    if (job.number === 1) return 'Switch off the Controller, then press Print.';
    return job.online
      ? `Printed receipt #${job.number} locally. Tap to take it.`
      : `Receipt #${job.number} printed locally, even offline.`;
  }

  return (
    <Example>
      <div className="receipt-station">
        <div
          className="printer"
          style={{ '--feed-duration': `${feedDuration}ms` } as CSSProperties}
          data-paper={paper}
          data-printing={printing}
        >
          <div className="printer-body">
            <div className="feed-light" />
            <div className="throat" />
          </div>
          {tickets.map((ticket, i) => {
            const depth = i + Number(collected);
            return (
              <div
                key={ticket.number}
                className="ticket"
                data-depth={depth}
                data-print={printing && depth === 0}
                aria-hidden={depth !== 0}
              >
                <Slip job={ticket} />
              </div>
            );
          })}
          <div className="blade" />
          {!collected && !printing && (
            <button
              type="button"
              className="take-receipt"
              aria-label="Take receipt"
              data-cursor="hint"
              data-cursor-label="Take receipt"
              onClick={() => {
                dispatch({ type: 'take' });
                play('turn');
              }}
            />
          )}
          <div className="printer-panel">
            <PrinterSwitch
              label="Controller connection"
              checked={online}
              onClick={() => {
                dispatch({ type: 'controller' });
                play(online ? 'close' : 'open');
              }}
            >
              Controller
            </PrinterSwitch>
            <PrinterSwitch
              label="Paper loaded"
              checked={paper}
              disabled={printing}
              onClick={(event) => {
                dispatch({
                  type: 'paper',
                  animate: event.detail !== 0 && motionAllowed(),
                });
                play('turn');
              }}
            >
              Paper
            </PrinterSwitch>
            <ActionButton
              className="print-key"
              icon={<IconPrinter size={18} stroke={1.8} aria-hidden="true" />}
              aria-label="Print receipt"
              onClick={(event) => {
                const animate = event.detail !== 0 && motionAllowed();
                dispatch({ type: 'print', animate });
                if (!paper || printing) play('select');
                else if (!animate) play('place');
              }}
            >
              Print
            </ActionButton>
            <SoundToggle />
          </div>
        </div>
      </div>
      <p className="demo-note" aria-live="polite">
        {status()}
      </p>
    </Example>
  );
}
