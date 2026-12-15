import { IconRotate } from '@tabler/icons-react';
import type { ComponentProps, ReactElement, ReactNode } from 'react';
import {
  IconButton,
  IconButtonGroup,
  type IconButtonProps,
} from '~/components/react/IconButton';
import '~/components/react/work/examples.css';

export function Example({ children }: { children: ReactNode }) {
  return (
    <IconButtonGroup>
      <figure className="project-example">{children}</figure>
    </IconButtonGroup>
  );
}

type ButtonProps = Omit<ComponentProps<'button'>, 'type' | 'aria-label'>;

export function ActionButton({
  icon,
  className = '',
  children,
  ...props
}: ButtonProps & {
  icon: ReactElement;
  children: string;
  'aria-label'?: string;
}) {
  return (
    <button {...props} type="button" className={`demo-key ${className}`.trim()}>
      {icon}
      {children}
    </button>
  );
}

export function ResetButton(
  props: Omit<IconButtonProps, 'children' | 'className'>,
) {
  return (
    <IconButton {...props} className="reset">
      <IconRotate size={20} stroke={1.8} aria-hidden="true" />
    </IconButton>
  );
}
