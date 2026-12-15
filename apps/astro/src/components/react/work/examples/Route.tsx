import '~/components/react/work/examples/route.css';
import { IconRoute } from '@tabler/icons-react';
import { type ReactNode, useState } from 'react';
import { SoundToggle } from '~/components/react/SoundToggle';
import {
  ActionButton,
  Example,
  ResetButton,
} from '~/components/react/work/Controls';
import { distance, initial, stops, withTerminals } from '~/lib/route-tour';
import { play } from '~/lib/sound';

const circle =
  'M23 4C14 2 4 9 3 19C2 30 12 35 23 32C34 29 36 16 30 9C26 4 18 3 12 7';

const points = stops.map(([x, y]) => [
  68 + (x - y) * 17,
  110 + (x + y - 20) * 17,
]);
export default function Route({
  children,
  optimal,
}: {
  children: ReactNode;
  optimal: number[];
}) {
  const [draw, setDraw] = useState(false);
  const [order, setOrder] = useState(initial);
  const [pick, setPick] = useState<number | null>(null);
  const length = distance(order);
  const solved = Math.abs(length - distance(optimal)) < 1e-8;
  const difference = length - distance(initial);
  const changed = order.some((id, i) => initial[i] !== id);
  function update(next: number[], animate: boolean) {
    if (pick === null && order.every((id, i) => id === next[i])) return;
    setDraw(animate);
    setOrder(next);
    setPick(null);
    play(next === initial ? 'home' : 'draw');
  }
  function select(id: number, animate: boolean) {
    if (pick === null || id === pick) {
      setPick(pick === null ? id : null);
      play(pick === null ? 'select' : 'close');
    } else
      update(
        order.map((n) => (n === pick ? id : n === id ? pick : n)),
        animate,
      );
  }
  function status() {
    if (pick !== null) return `Choose another stop to swap with ${pick}.`;
    if (solved) return 'Shortest distance across all 5,040 orders.';
    if (!changed) return 'Pick two stops to swap their order.';
    if (Math.abs(difference) < 0.005)
      return 'Both orders cover the same distance.';
    return `${Math.abs(difference).toFixed(2)} units ${difference < 0 ? 'shorter' : 'longer'} than the original.`;
  }
  return (
    <Example>
      <div className="route-map">
        <div className="route-plot">
          {children}
          <svg
            viewBox="0 0 476 280"
            role="img"
            aria-label={`Depot, stops ${order.join(', ')}, transfer station`}
          >
            <path
              className="tour-path"
              data-draw={draw}
              key={order.join()}
              d={`M${withTerminals(order)
                .map((id) => points[id].join(' '))
                .join(' L')}`}
              pathLength="1"
            />
            {points.map(([x, y], i) => (
              <g key={stops[i].join()} transform={`translate(${x} ${y})`}>
                {pick === i && (
                  <path
                    d={circle}
                    transform="translate(-18 -18)"
                    fill="none"
                    stroke="#ad381c"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                )}
                <circle
                  r={10}
                  fill={
                    pick === i
                      ? '#dd461d'
                      : i === 0 || i === 8
                        ? '#d3441a'
                        : '#24221d'
                  }
                />
                {i !== 0 && i !== 8 && (
                  <text className="map-number" y="5">
                    {i}
                  </text>
                )}
              </g>
            ))}
            <text x="68" y="88">
              Depot
            </text>
            <text x="408" y="88">
              Station
            </text>
          </svg>
          {initial.map((id) => (
            <button
              type="button"
              className="map-pick"
              data-stop={id}
              key={id}
              style={{
                left: `${(points[id][0] / 476) * 100}%`,
                top: `${(points[id][1] / 280) * 100}%`,
              }}
              aria-label={`Map stop ${id}`}
              aria-pressed={pick === id}
              onClick={(event) => select(id, event.detail !== 0)}
            />
          ))}
        </div>
        <div className="stops">
          {order.map((id) => (
            <button
              type="button"
              aria-label={`Stop ${id}`}
              key={id}
              aria-pressed={pick === id}
              onClick={(event) => select(id, event.detail !== 0)}
            >
              {id}
              <svg viewBox="0 0 36 36" aria-hidden="true">
                <path pathLength="1" d={circle} />
              </svg>
            </button>
          ))}
        </div>
      </div>
      <div className="demo-actions route-actions">
        <span className="length">
          <strong>{length.toFixed(2)}</strong> units
        </span>
        <ActionButton
          icon={<IconRoute size={18} stroke={1.9} aria-hidden="true" />}
          onClick={(event) => update(optimal, event.detail !== 0)}
        >
          Shortest route
        </ActionButton>
        <ResetButton
          label="Reset"
          hint="Reset route"
          disabled={!changed && pick === null}
          onClick={(event) => update(initial, event.detail !== 0)}
        />
        <SoundToggle />
      </div>
      <p className="demo-note" aria-live="polite">
        {status()}
      </p>
    </Example>
  );
}
