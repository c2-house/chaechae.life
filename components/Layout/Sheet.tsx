'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { cycleFocus } from './dialogFocus';
import styles from './Sheet.module.css';

interface Props {
  title: string;
  count?: number;
  trigger: ReactNode;
  triggerLabel: string;
  className: string;
  children: ReactNode;
}

export default function Sheet({ title, count, trigger, triggerLabel, className, children }: Props) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const outside = useRef(false);

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1024px)');
    const closeOnDesktop = () => {
      if (desktop.matches) dialog.current?.close();
    };
    desktop.addEventListener('change', closeOnDesktop);
    return () => desktop.removeEventListener('change', closeOnDesktop);
  }, []);

  function open(button: HTMLButtonElement) {
    const panel = dialog.current;
    if (!panel) return;
    button.focus({ preventScroll: true });
    panel.showModal();
    panel.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
  }

  return (
    <>
      <button
        className={className}
        type="button"
        aria-label={triggerLabel}
        aria-haspopup="dialog"
        aria-controls={id}
        onClick={(event) => open(event.currentTarget)}
      >
        {trigger}
      </button>
      <dialog
        ref={dialog}
        className={styles.sheet}
        data-scroll-lock=""
        id={id}
        aria-labelledby={id + '-title'}
        onKeyDown={(event) => cycleFocus(event.currentTarget, event)}
        onPointerDown={(event) => {
          outside.current = event.target === event.currentTarget;
        }}
        onClick={(event) => {
          if (
            (outside.current && event.target === event.currentTarget) ||
            (event.target instanceof Element && event.target.closest('a[href]'))
          ) {
            event.currentTarget.close();
          }
          outside.current = false;
        }}
      >
        <div>
          <header className={styles.title}>
            <h2 id={id + '-title'}>
              {title}
              {count !== undefined && <span>{count}개</span>}
            </h2>
            <button
              type="button"
              aria-label={triggerLabel + ' 닫기'}
              onClick={() => dialog.current?.close()}
            >
              <X size={21} aria-hidden />
            </button>
          </header>
          <div className={styles.body}>{children}</div>
        </div>
      </dialog>
    </>
  );
}
