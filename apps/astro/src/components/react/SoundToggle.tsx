import { IconVolume, IconVolume3 } from '@tabler/icons-react';
import { useSyncExternalStore } from 'react';
import { IconButton, IconButtonGroup } from '~/components/react/IconButton';
import { soundStatus, toggleSound } from '~/lib/sound';
import '~/styles/sound-toggle.css';

export function SoundToggle() {
  const status = useSyncExternalStore(
    soundStatus.listen,
    soundStatus.get,
    () => 'off',
  );
  const enabled = status === 'on';
  const unavailable = status === 'unavailable';
  return (
    <IconButton
      className="sound-toggle"
      aria-pressed={enabled}
      onClick={toggleSound}
      label={
        unavailable ? 'Sound unavailable. Retry sound effects' : 'Sound effects'
      }
      hint={
        unavailable
          ? 'Retry sound'
          : enabled
            ? 'Mute site sounds'
            : 'Enable site sounds'
      }
    >
      <IconVolume size={19} stroke={1.8} aria-hidden="true" />
      <IconVolume3 size={19} stroke={1.8} aria-hidden="true" />
    </IconButton>
  );
}

export default function HeaderSound() {
  return (
    <IconButtonGroup>
      <SoundToggle />
    </IconButtonGroup>
  );
}
