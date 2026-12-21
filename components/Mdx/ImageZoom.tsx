'use client';

import Image from 'next/image';
import { Expand, Minus, Plus, X } from 'lucide-react';
import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { cycleFocus } from '@/components/Layout/dialogFocus';
import styles from './ImageZoom.module.css';

interface Props {
  src: string;
  alt: string;
  caption?: string;
  width: number;
  height: number;
}

export default function ImageZoom({ children, ...props }: Props & { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button
        ref={trigger}
        type="button"
        className={styles.trigger}
        aria-haspopup="dialog"
        aria-label={`확대 · ${props.alt || props.caption || '본문 이미지'}`}
        onClick={(event) => {
          event.currentTarget.focus({ preventScroll: true });
          setOpen(true);
        }}
      >
        {children}
        <span aria-hidden>
          <Expand size={15} /> 확대
        </span>
      </button>
      {open && (
        <Viewer
          {...props}
          onClose={() => {
            setOpen(false);
            trigger.current?.focus({ preventScroll: true });
          }}
        />
      )}
    </>
  );
}

function Viewer({ src, alt, caption, width, height, onClose }: Props & { onClose: () => void }) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const [zoom, setZoom] = useState(2);

  useLayoutEffect(() => {
    const panel = dialog.current!;
    panel.showModal();
    return () => panel.close();
  }, []);

  useLayoutEffect(() => {
    const area = view.current!;
    const photo = image.current!;
    const layout = () => {
      const w = area.clientWidth;
      const h = area.clientHeight;
      const center = (scroll: number, viewport: number, length: number) =>
        photo.style.width && length > viewport ? (scroll + viewport / 2) / length : 0.5;
      const x = center(area.scrollLeft, w, photo.clientWidth);
      const y = center(area.scrollTop, h, photo.clientHeight);
      const fit = Math.min(w, (h * width) / height, width);
      photo.style.width = Math.round(fit * zoom) + 'px';
      area.scrollLeft = photo.clientWidth * x - w / 2;
      area.scrollTop = photo.clientHeight * y - h / 2;
    };
    layout();
    const observer = new ResizeObserver(layout);
    observer.observe(area);
    return () => observer.disconnect();
  }, [zoom, width, height]);

  useLayoutEffect(() => {
    const photo = image.current!;
    const from = dialog.current!.previousElementSibling?.getBoundingClientRect();
    if (!from || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const to = photo.getBoundingClientRect();
    const x = from.left + from.width / 2 - to.left - to.width / 2;
    const y = from.top + from.height / 2 - to.top - to.height / 2;
    const motion = photo.animate(
      [
        { transform: `translate(${x}px,${y}px) scale(${from.width / to.width})`, opacity: 0.75 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: 245, easing: 'cubic-bezier(.19,.75,.22,1)' },
    );
    return () => motion.cancel();
  }, []);

  return (
    <dialog
      ref={dialog}
      className={`not-prose ${styles.viewer}`}
      aria-labelledby={id}
      data-scroll-lock=""
      onKeyDown={(event) => cycleFocus(event.currentTarget, event)}
      onClose={(event) => {
        if (!event.currentTarget.open) onClose();
      }}
    >
      <header>
        <h2 id={id}>{caption || alt || '본문 이미지'}</h2>
        <button aria-label="이미지 닫기" type="button" onClick={() => dialog.current?.close()}>
          <X size={21} />
        </button>
      </header>
      <div
        className={styles.viewport}
        tabIndex={0}
        role="region"
        aria-label="확대 이미지. 스크롤하거나 방향키로 이동"
        ref={view}
        onDoubleClick={() => setZoom(zoom === 2 ? 3 : zoom > 2 ? 1 : 2)}
        onPointerDown={(event) => {
          image.current?.getAnimations().forEach((animation) => animation.cancel());
          if (event.pointerType !== 'mouse' || event.button !== 0) return;
          const area = event.currentTarget;
          area.setPointerCapture(event.pointerId);
          drag.current = {
            id: event.pointerId,
            x: event.clientX + area.scrollLeft,
            y: event.clientY + area.scrollTop,
          };
        }}
        onPointerMove={(event) => {
          const grip = drag.current;
          if (!grip || grip.id !== event.pointerId) return;
          event.currentTarget.scrollLeft = grip.x - event.clientX;
          event.currentTarget.scrollTop = grip.y - event.clientY;
        }}
        onLostPointerCapture={() => {
          drag.current = null;
        }}
      >
        <div>
          <Image
            ref={image}
            width={width}
            height={height}
            src={src}
            alt={alt}
            draggable={false}
            loading="eager"
          />
        </div>
      </div>
      <footer>
        <button
          type="button"
          aria-label="이미지 축소"
          disabled={zoom <= 1}
          onClick={() => setZoom(zoom - 0.5)}
        >
          <Minus size={18} />
        </button>
        <output>{zoom}×</output>
        <button
          type="button"
          aria-label="이미지 확대"
          disabled={zoom >= 4}
          onClick={() => setZoom(zoom + 0.5)}
        >
          <Plus size={18} />
        </button>
        <button type="button" onClick={() => setZoom(zoom === 1 ? 2 : 1)}>
          {zoom === 1 ? '확대 보기' : '화면 맞춤'}
        </button>
      </footer>
    </dialog>
  );
}
