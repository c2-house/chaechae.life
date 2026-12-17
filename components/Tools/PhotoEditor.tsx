'use client';

import { useLayoutEffect, useRef, useState, type PointerEvent, type FormEvent } from 'react';
import { drawMosaicTile, type CleanPhoto, type Mask } from '@/lib/media/photo-privacy';
import { useBlobSource } from './MediaControls';
import form from './ToolForms.module.css';
import styles from './UtilityTools.module.css';
import editor from './PhotoEditor.module.css';

type Point = { x: number; y: number };
const fields = { x: '왼쪽', y: '위쪽', width: '너비', height: '높이' } as const;

function rectangle(a: Point, b: Point): Mask {
  const x = Math.floor(Math.min(a.x, b.x));
  const y = Math.floor(Math.min(a.y, b.y));
  return {
    x,
    y,
    width: Math.ceil(Math.max(a.x, b.x)) - x,
    height: Math.ceil(Math.max(a.y, b.y)) - y,
  };
}

function maskStyle(mask: Mask, photo: CleanPhoto) {
  return {
    left: `${(mask.x / photo.width) * 100}%`,
    top: `${(mask.y / photo.height) * 100}%`,
    width: `${(mask.width / photo.width) * 100}%`,
    height: `${(mask.height / photo.height) * 100}%`,
  };
}

export default function PhotoEditor({
  photo,
  name,
  count,
  busy,
  solidMasks,
  onAdd,
  onUndo,
}: {
  photo: CleanPhoto;
  name: string;
  count: number;
  busy: boolean;
  solidMasks?: Mask[];
  onAdd: (mask: Mask) => void;
  onUndo: () => void;
}) {
  const { width, height } = photo;
  const source = useBlobSource<HTMLImageElement>(photo.blob);
  const start = useRef<(Point & { id: number }) | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const tile = useRef<HTMLCanvasElement>(null);
  const [draft, setDraft] = useState<Mask>();
  const [coords, setCoords] = useState({ x: '0', y: '0', width: '', height: '' });
  const [error, setError] = useState('');

  useLayoutEffect(() => {
    const image = stage.current?.querySelector('img');
    if (draft && tile.current && image?.naturalWidth) drawMosaicTile(tile.current, image, draft);
  }, [draft]);

  function point(event: PointerEvent<HTMLDivElement>): Point {
    const box = event.currentTarget.getBoundingClientRect();
    return {
      x: Math.min(width, Math.max(0, ((event.clientX - box.left) / box.width) * width)),
      y: Math.min(height, Math.max(0, ((event.clientY - box.top) / box.height) * height)),
    };
  }

  function applyCoordinates(event: FormEvent) {
    event.preventDefault();
    const mask = {
      x: Number(coords.x),
      y: Number(coords.y),
      width: Number(coords.width),
      height: Number(coords.height),
    };
    if (mask.x + mask.width > width || mask.y + mask.height > height) {
      setError('가림 영역이 사진 경계를 넘어요. 위치와 크기를 줄여 주세요.');
      return;
    }
    setError('');
    onAdd(mask);
  }

  return (
    <>
      <p className={form.hint}>
        {solidMasks
          ? '개인정보 위를 드래그하면 선택한 곳을 검은색으로 가려요.'
          : '얼굴이나 차량번호를 드래그하면 선택한 영역에 모자이크가 적용돼요.'}{' '}
        키보드로는 아래에서 위치와 크기를 입력할 수 있어요.
      </p>
      <div
        ref={stage}
        className={editor.stage}
        style={{
          width: `min(${width}px, ${(55 * width) / height}vh, 100%)`,
          aspectRatio: `${width}/${height}`,
        }}
        onPointerDown={(event) => {
          if (busy || !event.isPrimary || event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          start.current = { ...point(event), id: event.pointerId };
        }}
        onPointerMove={(event) => {
          if (start.current?.id === event.pointerId) {
            const selection = rectangle(start.current, point(event));
            setDraft(selection.width && selection.height ? selection : undefined);
          }
        }}
        onPointerUp={(event) => {
          if (start.current?.id !== event.pointerId) return;
          const end = point(event);
          const mask = rectangle(start.current, end);
          const moved = start.current.x !== end.x && start.current.y !== end.y;
          start.current = null;
          setDraft(undefined);
          if (!busy && moved && mask.width && mask.height) onAdd(mask);
        }}
        onLostPointerCapture={() => {
          start.current = null;
          setDraft(undefined);
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- The editor displays the local output blob. */}
        <img
          ref={source}
          alt={`${name} 저장 미리보기`}
          width={width}
          height={height}
          style={solidMasks ? { aspectRatio: `${width}/${height}` } : undefined}
          draggable={false}
        />
        {solidMasks?.map((mask, index) => (
          <span
            key={index}
            aria-hidden="true"
            style={{ ...maskStyle(mask, photo), position: 'absolute', background: '#000' }}
          />
        ))}
        {draft && solidMasks && (
          <span
            aria-hidden="true"
            className={editor.draft}
            style={{ ...maskStyle(draft, photo), background: '#000' }}
          />
        )}
        {draft && !solidMasks && (
          <canvas
            ref={tile}
            aria-hidden="true"
            className={editor.draft}
            style={maskStyle(draft, photo)}
          />
        )}
      </div>
      <div className={form.panelHeading}>
        <p className={form.selection}>
          {width} × {height}px · 가린 영역 {count}개
        </p>
        <button type="button" disabled={!count || busy} className={form.button} onClick={onUndo}>
          마지막 가림 취소
        </button>
      </div>
      <details className={styles.history}>
        <summary>숫자로 가림 영역 지정</summary>
        <form onSubmit={applyCoordinates}>
          <div className={editor.coordinates}>
            {(Object.keys(fields) as (keyof Mask)[]).map((key) => (
              <label key={key} className={form.field}>
                {fields[key]} (px)
                <input
                  type="number"
                  required
                  min={key === 'x' || key === 'y' ? 0 : 1}
                  max={key === 'x' || key === 'width' ? width : height}
                  value={coords[key]}
                  onChange={(e) => {
                    setCoords({ ...coords, [key]: e.target.value });
                    setError('');
                  }}
                />
              </label>
            ))}
          </div>
          <button className={form.button} disabled={busy}>
            영역 가리기
          </button>
          {error && (
            <p className={form.error} role="alert">
              {error}
            </p>
          )}
        </form>
      </details>
    </>
  );
}
