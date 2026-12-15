import type { CSSProperties } from 'react';
import {
  getMoonIllumination,
  getMoonPosition,
  getPosition,
  getTimes,
} from 'suncalc';
import { Stars } from '~/components/react/clock/Stars';
import panorama from '~/components/react/clock/teide.png';
import { profile } from '~/lib/profile';
import '~/components/react/clock/teide.css';

const { latitude, longitude } = profile.coordinates;
const clamp = (n: number) => Math.min(1, Math.max(0, n));
const pixel = (n: number) => Math.round(n) * 2;
const position = (x: number, y: number) => ({
  transform: `translate(${pixel(x)}px,${pixel(y)}px)`,
});

// Each plane has the same five rows, from midnight through blue hour and golden hour to daylight.
const planes = ['sky', 'cumulus', 'cirrus', 'land'] as const;
type Plane = (typeof planes)[number];
const stops = [-12, -5, 1, 8, 20] as const;
const frameHeight = (panorama.height * 2) / (planes.length * stops.length);
const scene = {
  '--landscape': `url(${panorama.src})`,
  height: frameHeight,
  width: panorama.width * 2,
} as CSSProperties;

function Layers({ light, plane }: { light: number[]; plane: Plane }) {
  const offset = planes.indexOf(plane) * light.length;
  return (
    <div className={`teide-${plane}`}>
      {light.map((opacity, i) => (
        <span
          key={offset + i}
          className="teide-layer"
          style={{
            backgroundPositionY: `${(offset + i) * -frameHeight}px`,
            opacity,
          }}
        />
      ))}
    </div>
  );
}

function Sun({ date, altitude }: { date: Date; altitude: number }) {
  const { sunrise, solarNoon, sunset } = getTimes(date, latitude, longitude);
  if (!sunrise || !sunset) return null;
  const noonAltitude = getPosition(solarNoon, latitude, longitude).altitude;
  const progress = clamp(
    (date.getTime() - sunrise.getTime()) /
      (sunset.getTime() - sunrise.getTime()),
  );
  return (
    <span
      className="teide-sun"
      style={position(10 + progress * 128, 41 - (35 * altitude) / noonAltitude)}
    />
  );
}

function Moon({ date }: { date: Date }) {
  const { altitude, azimuth } = getMoonPosition(date, latitude, longitude);
  const { fraction, waxing } = getMoonIllumination(date);
  // Cut each scanline on the shadow side of a ten-pixel disc.
  const path = [4, 8, 8, 10, 10, 10, 10, 8, 8, 4]
    .map((width, y) => {
      const lit = Math.round(fraction * width);
      const x = (10 - width) / 2 + (waxing ? width - lit : 0);
      return `M${x} ${y}h${lit}v1h-${lit}Z`;
    })
    .join('');
  return (
    <svg
      className="teide-moon"
      style={position(
        10 + 126 * clamp((azimuth - 55) / 250),
        40 - 34 * Math.sin((altitude * Math.PI) / 180),
      )}
      width="20"
      height="20"
      viewBox="0 0 10 10"
      shapeRendering="crispEdges"
    >
      <path d={path} fill="#fff5ce" />
    </svg>
  );
}

export function Teide({ date }: { date: Date }) {
  const { altitude } = getPosition(date, latitude, longitude);
  const light = stops.map((upper, index) => {
    if (!index) return 1;
    const lower = stops[index - 1];
    return clamp((altitude - lower) / (upper - lower));
  });
  return (
    <div className="teide" aria-hidden="true">
      <div className="teide-scene" style={scene}>
        <Layers plane="sky" light={light} />
        <div className="teide-night" style={{ opacity: 1 - light[2] }}>
          {light[2] < 1 && <Stars />}
          <Moon date={date} />
        </div>
        <Sun date={date} altitude={altitude} />
        <Layers plane="cirrus" light={light} />
        <Layers plane="cumulus" light={light} />
        <div className="teide-flock" style={{ opacity: light[3] }}>
          {light[3] > 0 && (
            <>
              <i />
              <i />
            </>
          )}
        </div>
        <Layers plane="land" light={light} />
      </div>
    </div>
  );
}
