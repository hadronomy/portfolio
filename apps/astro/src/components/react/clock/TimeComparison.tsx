import * as Popover from '@radix-ui/react-popover';
import * as Tooltip from '@radix-ui/react-tooltip';
import { IconRotate2 } from '@tabler/icons-react';
import { type ReactNode, useEffect, useState } from 'react';
import { Teide } from '~/components/react/clock/Teide';
import { play } from '~/lib/sound';
import { comparisonTime, timeIn } from '~/lib/time-comparison';
import '~/components/react/clock/clock.css';

const atHome = timeIn('Atlantic/Canary');
const hours = 12;
const steps = hours * 4;
const marks = Array.from({ length: steps + 1 }, (_, i) => i);

function Comparison() {
  const [now, setNow] = useState(() => new Date());
  const [step, setStep] = useState(0);
  const [localTime] = useState(() =>
    timeIn(Intl.DateTimeFormat().resolvedOptions().timeZone),
  );

  useEffect(() => {
    if (step !== 0) return;
    const id = setTimeout(
      () => setNow(new Date()),
      60000 - (Date.now() % 60000),
    );
    return () => clearTimeout(id);
  }, [now, step]);

  const instant = comparisonTime(now, step);
  const home = atHome(instant);
  const local = localTime(instant);

  function select(value: number) {
    if (!value) setNow(new Date());
    if (value !== step) play(value === 0 ? 'home' : 'tick');
    setStep(value);
  }

  return (
    <>
      <Teide date={instant} />
      <div className="clock-readings">
        <span>Canary Islands</span>
        <span>{home.date}</span>
        <strong>{home.time}</strong>
        <span>Your time</span>
        <span>{local.date}</span>
        <strong>{local.time}</strong>
      </div>
      <div className="clock-ruler">
        <div aria-hidden="true">
          {marks.map((i) => (
            <i key={i} />
          ))}
        </div>
        <input
          type="range"
          min={-steps}
          max={steps}
          value={step}
          onChange={(event) => select(event.target.valueAsNumber)}
          aria-label="Compare times in 15-minute steps"
          aria-valuetext={`Canary Islands ${home.date} ${home.time}, your time ${local.date} ${local.time}`}
        />
      </div>
      <div className="clock-limits">
        <span>−{hours} h</span>
        <button
          type="button"
          onClick={() => {
            if (step) select(0);
          }}
          aria-label="Return to the current time"
          aria-disabled={step === 0}
        >
          <IconRotate2 size={14} stroke={1.8} aria-hidden="true" />
          Now
        </button>
        <span>+{hours} h</span>
      </div>
    </>
  );
}

export default function TimeComparison({ children }: { children: ReactNode }) {
  return (
    <Popover.Root>
      <Tooltip.Provider delayDuration={500}>
        <Tooltip.Root>
          <Tooltip.Trigger asChild>
            <Popover.Trigger
              className="clock-trigger"
              onClick={(event) => {
                play(
                  event.currentTarget.getAttribute('aria-expanded') === 'true'
                    ? 'close'
                    : 'open',
                );
              }}
            >
              <span className="sr-only">Compare times. Current time </span>
              {children}
            </Popover.Trigger>
          </Tooltip.Trigger>
          <Tooltip.Portal>
            <Tooltip.Content
              className="clock-hint"
              side="bottom"
              sideOffset={4}
            >
              Compare times
            </Tooltip.Content>
          </Tooltip.Portal>
        </Tooltip.Root>
      </Tooltip.Provider>
      <Popover.Portal>
        <Popover.Content
          className="clock-panel"
          aria-label="Time in the Canary Islands and your time"
          align="end"
          alignOffset={-82}
          sideOffset={5}
          collisionPadding={12}
          hideWhenDetached
        >
          <Comparison />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
