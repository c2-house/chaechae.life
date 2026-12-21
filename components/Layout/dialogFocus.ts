// Keep Tab inside the overlay even in browsers that would move it into the address bar.
export function cycleFocus(
  panel: HTMLElement | null,
  event: Pick<KeyboardEvent, 'key' | 'shiftKey' | 'preventDefault'>,
) {
  if (!panel || event.key !== 'Tab') return;
  const controls = panel.querySelectorAll<HTMLElement>(
    'a[href], button:not(:disabled), [tabindex="0"]',
  );
  if (!controls.length) return;

  const first = controls[0];
  const last = controls[controls.length - 1];
  if (document.activeElement === (event.shiftKey ? first : last)) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  }
}
