import { getHotkeyManager } from '@tanstack/hotkeys';
import { copyFromButton } from '~/components/copy-button';
import { writeClipboard } from '~/lib/clipboard';
import { toast } from '~/lib/toast';

class CopyShortcut extends HTMLElement {
  private attempt = 0;
  private events?: AbortController;

  private get address() {
    const address = this.dataset.address;
    if (!address) throw new Error('CopyShortcut requires an address.');
    return address;
  }

  connectedCallback() {
    this.events = new AbortController();
    const { signal } = this.events;
    const shortcut = getHotkeyManager().register(
      'C',
      () => {
        if (!window.getSelection()?.toString()) void this.copy(false);
      },
      { preventDefault: false, requireReset: true },
    );
    signal.addEventListener('abort', () => shortcut.unregister());

    document.addEventListener(
      'click',
      (event) => {
        if (
          event.target instanceof Element &&
          event.target.closest('[data-copy-email]')
        ) {
          void this.copy(event.detail > 0);
        }
      },
      { signal },
    );
    document.addEventListener(
      'copy-result',
      (event) => {
        if (
          !(event instanceof CustomEvent) ||
          !(event.target instanceof Element) ||
          event.target.id !== 'copy-email'
        )
          return;
        event.preventDefault();
        this.report(event.detail.copied, event.detail.pointer);
      },
      { signal },
    );
  }

  disconnectedCallback() {
    this.events?.abort();
    this.attempt++;
  }

  private async copy(pointer: boolean) {
    const button = document.getElementById('copy-email');
    if (button) return copyFromButton(button, pointer);

    // Articles share the shortcut without rendering the Contact section.
    const attempt = ++this.attempt;
    const copied = await writeClipboard(this.address);
    if (!this.isConnected || attempt !== this.attempt) return;
    this.report(copied, pointer);
  }

  private report(copied: boolean, pointer: boolean) {
    const address = this.address;
    const options = { id: 'copy-email', instant: !pointer };
    if (!copied) {
      toast('Couldn’t copy email', {
        ...options,
        tone: 'error',
        icon: 'mail-error',
        field: {
          label: 'Select email address to copy manually',
          value: address,
        },
      });
      return;
    }

    toast('Copied', {
      ...options,
      tone: 'success',
      icon: 'mail-check',
      detail: address,
    });
    document.dispatchEvent(
      new CustomEvent('email-copied', { detail: { pointer } }),
    );
  }
}

if (!customElements.get('copy-shortcut'))
  customElements.define('copy-shortcut', CopyShortcut);
