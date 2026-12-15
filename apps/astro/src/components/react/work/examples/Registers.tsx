import {
  IconArrowRight,
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
  IconPlayerSkipBack,
  IconPlayerSkipForward,
  IconRotate,
} from '@tabler/icons-react';
import { useEffect, useEffectEvent, useState } from 'react';
import { SoundToggle } from '~/components/react/SoundToggle';
import {
  ActionButton,
  Example,
  ResetButton,
} from '~/components/react/work/Controls';
import { play } from '~/lib/sound';
import '~/components/react/work/examples/ram.css';

import { program, trace } from '~/lib/ram-trace';

export default function Registers() {
  const [values, setValues] = useState(['13', '21']);
  const [step, setStep] = useState(0);
  const [running, setRunning] = useState(false);
  const states = trace(Number(values[0]), Number(values[1]));
  const end = states.length - 1;
  const state = states[step];
  const previous = states[step - 1];
  const next = states[step + 1];
  function move(n: number, run = false) {
    setStep(n);
    setRunning(run && n < end);
    if (n !== step) play(n === end ? 'confirm' : n === 0 ? 'home' : 'step');
  }
  const tick = useEffectEvent(() => {
    if (running && step < end) move(step + 1, true);
  });
  useEffect(() => {
    if (!running) return;
    const pauseOnHide = () => {
      if (document.hidden) setRunning(false);
    };
    document.addEventListener('visibilitychange', pauseOnHide);
    return () => document.removeEventListener('visibilitychange', pauseOnHide);
  }, [running]);
  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(tick, 1280);
    return () => window.clearTimeout(timer);
  }, [running, step]);
  function jump(line: number) {
    const later = states.findIndex((s, i) => s.line === line && i > step);
    move(later < 0 ? states.findIndex((s) => s.line === line) : later);
  }
  const RunIcon = running
    ? IconPlayerPauseFilled
    : step === end
      ? IconRotate
      : IconPlayerPlayFilled;
  return (
    <Example>
      <div className="ram-machine">
        <div className="ram-toolbar">
          <span>main.ram</span>
          <span>
            {step === 0
              ? 'Ready'
              : step === end
                ? 'Finished'
                : `Step ${step} of ${end}`}
          </span>
        </div>
        <div className="ram-workspace">
          <ol aria-label="Program">
            {program.map(([label, op, arg], line) => (
              <li key={op}>
                <button
                  type="button"
                  aria-label={`Line ${line + 1}, ${label} ${op} ${arg}`}
                  aria-current={state.line === line ? 'step' : undefined}
                  disabled={!states.some((s) => s.line === line)}
                  onClick={() => jump(line)}
                >
                  <span className="line-number">{line + 1}</span>
                  <span className="line-label">{label}</span>
                  <code>
                    {op} {arg}
                  </code>
                </button>
              </li>
            ))}
          </ol>
          <div className="ram-inspector">
            <div className="ram-input">
              <span>Input</span>
              <div>
                {values.map((v, i) => (
                  <input
                    type="text"
                    key={i === 0 ? 'a' : 'b'}
                    inputMode="numeric"
                    aria-label={i === 0 ? 'First number' : 'Second number'}
                    value={v}
                    data-read={state.cursor > i}
                    onFocus={(e) => {
                      setRunning(false);
                      e.currentTarget.select();
                    }}
                    onChange={(e) => {
                      if (!/^\d{0,2}$/.test(e.target.value)) return;
                      setValues(
                        values.map((n, k) => (i === k ? e.target.value : n)),
                      );
                      setRunning(false);
                      setStep(0);
                    }}
                    onBlur={() =>
                      setValues(values.map((n) => String(Number(n))))
                    }
                  />
                ))}
                <code data-read={state.cursor === 3}>0</code>
              </div>
            </div>
            <dl>
              {(['r0', 'sum', 'output'] as const).map((key) => (
                <div
                  key={key}
                  data-changed={!!previous && previous[key] !== state[key]}
                >
                  <dt>
                    {key === 'r0' ? 'R0' : key === 'sum' ? 'sum' : 'Output'}
                  </dt>
                  <dd>
                    {previous &&
                      previous[key] !== state[key] &&
                      key !== 'output' && (
                        <span>
                          {previous[key]}
                          <span className="sr-only"> to </span>
                          <IconArrowRight size={14} aria-hidden="true" />
                        </span>
                      )}
                    <b key={state[key]}>{state[key]}</b>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
        <div className="ram-context" aria-live={running ? 'off' : 'polite'}>
          <span>{state.note}</span>
          <span>{next ? `Next is line ${next.line + 1}` : 'Halted'}</span>
        </div>
        <div className="demo-actions ram-actions">
          <ActionButton
            icon={
              <RunIcon
                size={RunIcon === IconRotate ? 17 : 16}
                aria-hidden="true"
              />
            }
            onClick={() => {
              if (running) {
                setRunning(false);
                play('close');
              } else move(step === end ? 1 : step + 1, true);
            }}
          >
            {running
              ? 'Pause'
              : step === end
                ? 'Replay'
                : step
                  ? 'Resume'
                  : 'Run'}
          </ActionButton>
          <button
            type="button"
            className="ram-step"
            aria-label="Back"
            disabled={!step}
            onClick={() => move(step - 1)}
          >
            <IconPlayerSkipBack size={17} stroke={1.9} aria-hidden="true" />
            <span>Back</span>
          </button>
          <button
            type="button"
            className="ram-step"
            aria-label="Step"
            disabled={step === end}
            onClick={() => move(step + 1)}
          >
            <IconPlayerSkipForward size={17} stroke={1.9} aria-hidden="true" />
            <span>Step</span>
          </button>
          <ResetButton
            label="Reset program"
            disabled={step === 0}
            onClick={() => move(0)}
          />
          <SoundToggle />
        </div>
      </div>
    </Example>
  );
}
