import { atom } from 'nanostores';

type Duration = number | 'until-dismissed';

type ToastAction = Readonly<{ label: string; run: () => void }>;

export type ToastOptions = {
  /** Reuse an ID to bring the updated message to the front and restart its timer. */
  id?: string;
  tone?: 'info' | 'success' | 'error';
  /** Name of a data-toast-icon in the Toaster slot. Defaults to the tone. */
  icon?: string;
  /** Skip motion for keyboard shortcuts. */
  instant?: boolean;
} & (
  | {
      detail?: string;
      /** Milliseconds, or keep the message open until dismissal or a same-ID update. */
      duration?: Duration;
      field?: never;
      action?: never;
    }
  | {
      /** One optional task. The toast stays until the user acts or dismisses it. */
      action: ToastAction;
      detail?: string;
      duration?: never;
      field?: never;
    }
  | {
      /** A selectable value always stays until dismissal. */
      field: Readonly<{ label: string; value: string }>;
      detail?: never;
      duration?: never;
      action?: never;
    }
);

export type Toast = Readonly<{
  id: string | symbol;
  message: string;
  tone: NonNullable<ToastOptions['tone']>;
  icon?: string;
  instant: boolean;
  detail?: string;
  field?: ToastOptions['field'];
  action?: ToastAction;
  duration: Duration;
  dismiss: () => void;
}>;

const maxVisible = 4;

export function createToastQueue() {
  const stack = atom<readonly Toast[]>([]);
  // Each version owns its remaining time. Replacing an ID starts a fresh clock.
  const remaining = new WeakMap<Toast, number>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let deadline = 0;
  let paused = false;

  function stop(item?: Toast) {
    if (timer === undefined || !item) return;
    clearTimeout(timer);
    timer = undefined;
    remaining.set(item, Math.max(0, deadline - performance.now()));
  }

  function start(item?: Toast) {
    if (paused || !item || item.duration === 'until-dismissed') return;
    const delay = remaining.get(item) ?? item.duration;
    deadline = performance.now() + delay;
    timer = setTimeout(item.dismiss, delay);
  }

  function setPaused(next: boolean) {
    if (paused === next) return;
    paused = next;
    const front = stack.get()[0];
    if (paused) stop(front);
    else start(front);
  }

  function publish(items: readonly Toast[]) {
    const [front] = stack.get();
    if (front !== items[0]) {
      stop(front);
      start(items[0]);
    }
    stack.set(items);
  }

  function show(message: string, options: ToastOptions = {}) {
    const {
      id = Symbol(),
      duration = 2200,
      tone = 'info',
      instant = false,
      icon,
      detail,
      field,
      action,
    } = options;
    if (action && !action.label.trim())
      throw new TypeError('Give the toast action a visible label.');
    if (
      duration !== 'until-dismissed' &&
      (!Number.isInteger(duration) || duration <= 0 || duration > 2_147_483_647)
    )
      throw new RangeError(
        "Use 'until-dismissed' or a duration of 1 to 2147483647 milliseconds.",
      );

    // A caller can dismiss only the version it opened, even after ID reuse.
    function dismiss() {
      const items = stack.get();
      if (items.includes(item))
        publish(items.filter((entry) => entry !== item));
    }

    // Retire this version before the callback can publish another with the same ID.
    function bindAction({ label, run }: ToastAction): ToastAction {
      return {
        label,
        run() {
          if (!stack.get().includes(item)) return;
          dismiss();
          run();
        },
      };
    }

    const item: Toast = {
      id,
      message,
      tone,
      icon,
      instant,
      detail,
      field: field && { ...field },
      action: action && bindAction(action),
      duration: field || action ? 'until-dismissed' : duration,
      dismiss,
    };
    const items = [item, ...stack.get().filter((entry) => entry.id !== id)];
    if (items.length > maxVisible) {
      // Prefer a recovery action over an older confirmation, but always show the new arrival.
      const oldest = items.findLastIndex(
        (entry) => entry.duration !== 'until-dismissed',
      );
      items.splice(oldest > 0 ? oldest : items.length - 1, 1);
    }
    publish(items);
    return dismiss;
  }

  function clear() {
    publish([]);
  }

  return { show, subscribe: stack.subscribe, setPaused, clear };
}

export const toasts = createToastQueue();

/** Call from a client handler. The returned function dismisses this message. */
export const toast = toasts.show;
