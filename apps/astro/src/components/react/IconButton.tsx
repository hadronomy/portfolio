import * as Tooltip from '@radix-ui/react-tooltip';
import {
  type ComponentProps,
  createContext,
  type ReactNode,
  use,
  useId,
  useState,
} from 'react';
import '~/styles/icon-button.css';

function useHintGroup() {
  const [active, setActive] = useState<string | null>(null);

  function change(id: string, open: boolean) {
    if (open) setActive(id);
    else setActive((current) => (current === id ? null : current));
  }

  return { active, change };
}

const HintGroup = createContext<ReturnType<typeof useHintGroup> | null>(null);

export function IconButtonGroup({ children }: { children: ReactNode }) {
  const hints = useHintGroup();
  return (
    <Tooltip.Provider delayDuration={450}>
      <HintGroup value={hints}>{children}</HintGroup>
    </Tooltip.Provider>
  );
}

type ButtonProps = Omit<ComponentProps<'button'>, 'type' | 'aria-label'>;

export type IconButtonProps = ButtonProps & {
  label: string;
  hint?: string;
  inDialog?: boolean;
  children: ReactNode;
};

export function IconButton({
  label,
  hint = label,
  inDialog = false,
  className = '',
  children,
  onPointerEnter,
  ...props
}: IconButtonProps) {
  const id = useId();
  const group = use(HintGroup);
  if (!group) throw new Error('IconButton requires an IconButtonGroup.');

  const tip = (
    <Tooltip.Content
      className="control-tip"
      side={inDialog ? 'bottom' : 'top'}
      sideOffset={3}
      align="end"
      collisionPadding={8}
    >
      {hint}
    </Tooltip.Content>
  );
  return (
    <Tooltip.Root
      open={group.active === id}
      onOpenChange={(open) => group.change(id, open)}
    >
      <Tooltip.Trigger
        {...props}
        type="button"
        className={`icon-button ${className}`.trim()}
        aria-label={label}
        onPointerEnter={(event) => {
          onPointerEnter?.(event);
          // A fast move can cross two controls in one event. Give the
          // destination priority over the path to the previous tooltip.
          if (group.active && event.pointerType !== 'touch' && !props.disabled)
            group.change(id, true);
        }}
      >
        {children}
      </Tooltip.Trigger>
      {/* A modal dialog sits above every portal mounted on the document body. */}
      {inDialog ? tip : <Tooltip.Portal>{tip}</Tooltip.Portal>}
    </Tooltip.Root>
  );
}
