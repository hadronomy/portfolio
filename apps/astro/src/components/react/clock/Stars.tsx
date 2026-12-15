import { memo } from 'react';
import '~/components/react/clock/stars.css';

// Positions in native pixels. The offsets spread the flashes over the first few seconds.
const stars = [
  [14, 10, 6.1, 2.1],
  [29, 14, 4.7, 1.3],
  [42, 4, 7.4, 6.4],
  [50, 22, 5.2, 2.2],
  [59, 10, 5.1, 0.3],
  [72, 19, 7.3, 4],
  [83, 6, 5.8, 1.8],
  [93, 15, 6.7, 5.9],
  [123, 9, 6.6, 4.7],
  [98, 23, 4.4, 1.3],
  [36, 5, 5.1, 4.1],
  [67, 4, 7.1, 2.4],
  [108, 4, 7.8, 2],
  [116, 19, 5.6, 4.9],
  [133, 5, 6.3, 3.8],
  [143, 23, 4.9, 1.8],
];

export const Stars = memo(function Stars() {
  return (
    <div className="teide-stars">
      {stars.map(([x, y, duration, delay]) => (
        <i
          key={x}
          style={{
            left: x * 2,
            top: y * 2,
            animationDuration: `${duration}s`,
            animationDelay: `-${delay}s`,
          }}
        />
      ))}
      <span className="meteor" />
    </div>
  );
});
