'use client';

import { useRef, useState } from 'react';
import { createZip, downloadBlob } from '@/lib/media/browser';
import { openPhoto, renderPhoto, type CleanPhoto, type Mask } from '@/lib/media/photo-privacy';
import { MediaFileInput } from './MediaControls';
import PhotoEditor from './PhotoEditor';
import editor from './PhotoEditor.module.css';
import form from './ToolForms.module.css';
import styles from './UtilityTools.module.css';

type Photo = CleanPhoto & { id: number; name: string; base: Blob; masks: Mask[] };
const outputName = (photo: Photo) => `photo-${photo.id}.png`;
const message = (cause: unknown) =>
  cause instanceof Error ? cause.message : '처리하지 못했어요. 다시 시도해 주세요.';

export default function PhotoPrivacy() {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [activeId, setActiveId] = useState(0);
  const [status, setStatus] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const nextId = useRef(1);
  const active = photos.find((photo) => photo.id === activeId) ?? photos[0];
  const busy = Boolean(status);

  async function addFiles(files: File[]) {
    const added: Photo[] = [];
    const failures: string[] = [];
    const slots = 12 - photos.length;
    if (files.length > slots)
      failures.push(
        `사진은 한 번에 12장까지 보관해요. 선택한 사진 중 ${
          files.length - slots
        }장은 추가하지 않았어요.`,
      );
    setErrors([]);
    try {
      for (const file of files.slice(0, slots)) {
        setStatus(`${file.name} 처리 중…`);
        try {
          const clean = await openPhoto(file);
          added.push({
            ...clean,
            id: nextId.current++,
            name: file.name,
            base: clean.blob,
            masks: [],
          });
        } catch (cause) {
          failures.push(`${file.name} · ${message(cause)}`);
        }
      }
      if (added.length) {
        setPhotos((current) => [...current, ...added]);
        setActiveId(added[0].id);
      }
      setErrors(failures);
    } finally {
      setStatus('');
    }
  }

  async function applyMasks(masks: Mask[]) {
    if (busy || !active) return;
    setStatus('가림을 적용하는 중…');
    setErrors([]);
    try {
      const blob = masks.length ? (await renderPhoto(active.base, masks)).blob : active.base;
      setPhotos((current) =>
        current.map((photo) => (photo.id === active.id ? { ...photo, blob, masks } : photo)),
      );
    } catch (cause) {
      setErrors([`가림 변경을 저장하지 못했어요. ${message(cause)}`]);
    } finally {
      setStatus('');
    }
  }

  async function saveZip() {
    setStatus('ZIP 파일을 만드는 중…');
    setErrors([]);
    try {
      const zip = await createZip(
        photos.map((photo) => ({ name: outputName(photo), blob: photo.blob })),
      );
      downloadBlob(zip, 'photos.zip');
    } catch (cause) {
      setErrors([message(cause)]);
    } finally {
      setStatus('');
    }
  }

  return (
    <div className={form.tool}>
      <section className={form.panel}>
        <div className={editor.heading}>
          <h2>사진 선택</h2>
          <p role="status" className={form.status} title={status || undefined}>
            {status}
          </p>
        </div>
        <MediaFileInput
          multiple
          disabled={busy || photos.length >= 12}
          label="사진 추가"
          accept="image/jpeg,image/png,image/webp"
          hint="JPG·PNG·WebP 최대 12장 · 장당 32MB, 3,200만 화소, 한 변 16,384px 이하"
          onFiles={addFiles}
        />
        <p className={form.hint}>
          이 브라우저에서 사진의 픽셀로 새 PNG를 만들어요. 원본의 EXIF, GPS 위치, 기기 정보와
          파일명은 저장본에 옮기지 않아요. 움직이는 사진은 한 장면으로 저장해요.
        </p>
        {photos.length > 0 && (
          <>
            <ul className={form.results}>
              {photos.map((photo) => (
                <li key={photo.id} className={form.resultRow}>
                  <button
                    className={form.resultChoice}
                    type="button"
                    disabled={busy}
                    aria-pressed={active?.id === photo.id}
                    onClick={() => setActiveId(photo.id)}
                  >
                    <strong>{photo.name}</strong>
                    <span className={form.resultSizes}>
                      {outputName(photo)} · 가림 {photo.masks.length}개
                    </span>
                  </button>
                  <button
                    className={form.button}
                    type="button"
                    disabled={busy}
                    aria-label={`${photo.name} 목록에서 삭제`}
                    onClick={() =>
                      setPhotos((current) => current.filter((item) => item.id !== photo.id))
                    }
                  >
                    삭제
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
      {active && (
        <section className={form.panel}>
          <h2 className={form.comparisonTitle}>{active.name}</h2>
          <PhotoEditor
            key={active.id}
            photo={active}
            name={active.name}
            count={active.masks.length}
            busy={busy}
            onAdd={(mask) => applyMasks([...active.masks, mask])}
            onUndo={() => applyMasks(active.masks.slice(0, -1))}
          />
          <div className={styles.row}>
            <button
              type="button"
              className={form.primary}
              disabled={busy}
              onClick={() => downloadBlob(active.blob, outputName(active))}
            >
              이 사진 PNG 저장
            </button>
            {photos.length > 1 && (
              <button type="button" className={form.button} disabled={busy} onClick={saveZip}>
                전체 {photos.length}장 ZIP 저장
              </button>
            )}
          </div>
        </section>
      )}
      {errors.length > 0 && (
        <ul role="alert" className={form.error}>
          {errors.map((error, index) => (
            <li key={index}>{error}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
