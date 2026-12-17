'use client';

import { useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react';
import {
  mergePhotos,
  openSource,
  type MergePhoto,
  type OutputSettings,
} from '@/lib/media/photo-export';
import { mergeLayout, outputError, type MergeOptions } from '@/lib/media/photo-layout';
import { MediaFileInput } from './MediaControls';
import PhotoEditor from './PhotoEditor';
import {
  PhotoOutputFields,
  PhotoResult,
  photoLimits,
  photoTypes,
  usePhotoTask,
} from './PhotoOutput';
import form from './ToolForms.module.css';
import styles from './UtilityTools.module.css';
import editor from './PhotoTools.module.css';

const defaults = {
  vertical: true,
  matchSize: false,
  gap: '0',
  margin: '0',
  align: 'center' as MergeOptions['align'],
  background: '#ffffff',
  numbered: false,
};

const initialOutput: OutputSettings = { format: 'png', limit: '' };

export default function ImageMerge() {
  const [photos, setPhotos] = useState<MergePhoto[]>([]);
  const [selectedId, setSelectedId] = useState<number>();
  const [issues, setIssues] = useState<string[]>([]);
  const [settings, setSettings] = useState(defaults);
  const [output, setOutput] = useState(initialOutput);
  const id = useRef(0);
  const task = usePhotoTask();
  const active = photos.find((item) => item.id === selectedId) ?? photos[0];
  const { gap, margin, vertical, matchSize } = settings;
  const layout =
    photos.length && gap && margin
      ? mergeLayout(photos, { ...settings, gap: Number(gap), margin: Number(margin) })
      : undefined;
  const layoutError = layout && outputError(layout);
  const effectiveOutput = output.format === 'png' ? initialOutput : output;

  function reset() {
    task.clear();
    setIssues([]);
    setPhotos([]);
    setSelectedId(undefined);
    setSettings(defaults);
    setOutput(initialOutput);
  }

  function add(files: File[]) {
    setIssues([]);
    task.run(async (signal, report) => {
      const errors: string[] = [];
      const added: MergePhoto[] = [];
      for (const [index, file] of files.entries()) {
        if (photos.length + added.length >= 12) {
          errors.push('한 번에 12장까지 합칠 수 있어요. 나머지 파일은 제외했어요.');
          break;
        }
        report(`사진을 읽고 있어요. ${index + 1} / ${files.length}장`);
        try {
          const photo = await openSource(file, signal);
          added.push({ ...photo, id: ++id.current, masks: [] });
        } catch (error) {
          errors.push(
            `${file.name} · ${error instanceof Error ? error.message : '사진을 확인해 주세요.'}`,
          );
        }
        signal.throwIfAborted();
      }
      setIssues(errors);
      setPhotos([...photos, ...added]);
    });
  }

  function changePhotos(next: MergePhoto[]) {
    task.clear();
    setIssues([]);
    setPhotos(next);
  }

  function move(index: number, step: number) {
    const next = photos.slice();
    const [item] = next.splice(index, 1);
    next.splice(index + step, 0, item);
    changePhotos(next);
    setSelectedId(item.id);
  }

  function updateMasks(masks: MergePhoto['masks']) {
    changePhotos(photos.map((photo) => (photo.id === active.id ? { ...photo, masks } : photo)));
  }

  return (
    <div className={form.tool}>
      <section className={form.panel}>
        <div className={form.panelHeading}>
          <h2>
            사진 순서 <span>{photos.length} / 12장</span>
          </h2>
          <button type="button" className={form.button} onClick={reset}>
            초기화
          </button>
        </div>
        <MediaFileInput
          accept={photoTypes}
          multiple
          disabled={task.busy || photos.length === 12}
          label="사진 추가"
          hint={photoLimits}
          onFiles={add}
        />
        {issues.length > 0 && (
          <ul className={form.error} role="alert">
            {issues.map((issue, index) => (
              <li key={index}>{issue}</li>
            ))}
          </ul>
        )}
        {photos.length > 0 && (
          <>
            <p className={form.hint}>
              목록에서 사진을 선택하면 아래에서 개인정보를 가릴 수 있어요.
            </p>
            <ol className={form.results}>
              {photos.map((photo, index) => {
                const size = layout?.placements[index];
                const label = `${index + 1}번 ${photo.file.name}`;
                return (
                  <li key={photo.id} className={form.resultRow}>
                    <button
                      className={form.resultChoice}
                      type="button"
                      aria-pressed={active.id === photo.id}
                      disabled={task.busy}
                      onClick={() => setSelectedId(photo.id)}
                    >
                      <strong>{label}</strong>
                      <span className={form.resultSizes}>
                        {photo.width} × {photo.height}px
                        {size && ` → ${size.width} × ${size.height}px`} · 가림 {photo.masks.length}
                        개
                      </span>
                    </button>
                    <div className={editor.reorder}>
                      <button
                        type="button"
                        className={form.button}
                        disabled={task.busy || index === 0}
                        aria-label={`${label} 위로`}
                        onClick={() => move(index, -1)}
                      >
                        <ArrowUp size={18} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className={form.button}
                        disabled={task.busy || index === photos.length - 1}
                        aria-label={`${label} 아래로`}
                        onClick={() => move(index, 1)}
                      >
                        <ArrowDown size={18} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className={form.button}
                        disabled={task.busy}
                        aria-label={`${label} 삭제`}
                        onClick={() => changePhotos(photos.filter((item) => item.id !== photo.id))}
                      >
                        <Trash2 size={18} aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ol>
          </>
        )}
      </section>
      {active && (
        <section className={form.panel}>
          <h2 className={form.comparisonTitle}>{photos.indexOf(active) + 1}번 사진 가리기</h2>
          <PhotoEditor
            key={active.id}
            name={active.file.name}
            photo={active}
            solidMasks={active.masks}
            busy={task.busy}
            count={active.masks.length}
            onAdd={(mask) => updateMasks([...active.masks, mask])}
            onUndo={() => updateMasks(active.masks.slice(0, -1))}
          />
        </section>
      )}
      <form
        className={form.panel}
        onChange={task.clear}
        onSubmit={(event) => {
          event.preventDefault();
          if (!layout || layoutError || photos.length < 2 || task.busy) return;
          task.run((signal, report) =>
            mergePhotos(photos, layout, { ...settings, ...effectiveOutput }, signal, report),
          );
        }}
      >
        <fieldset className={form.fields} disabled={task.busy}>
          <legend>이어 붙이기</legend>
          <div className={form.fieldGrid}>
            <label className={form.field}>
              방향
              <select
                value={vertical ? 'vertical' : 'horizontal'}
                onChange={(event) =>
                  setSettings({ ...settings, vertical: event.target.value === 'vertical' })
                }
              >
                <option value="vertical">세로</option>
                <option value="horizontal">가로</option>
              </select>
            </label>
            <label className={form.field}>
              크기
              <select
                value={matchSize ? 'match' : 'original'}
                onChange={(event) =>
                  setSettings({ ...settings, matchSize: event.target.value === 'match' })
                }
              >
                <option value="original">원본 크기 유지</option>
                <option value="match">
                  {vertical ? '가장 좁은 폭에 맞추기' : '가장 낮은 높이에 맞추기'}
                </option>
              </select>
            </label>
            <label className={form.field}>
              정렬
              <select
                value={settings.align}
                disabled={matchSize}
                onChange={(event) =>
                  setSettings({ ...settings, align: event.target.value as MergeOptions['align'] })
                }
              >
                <option value="start">{vertical ? '왼쪽' : '위쪽'}</option>
                <option value="center">가운데</option>
                <option value="end">{vertical ? '오른쪽' : '아래쪽'}</option>
              </select>
            </label>
            <label className={form.field}>
              사진 간격 (px)
              <input
                type="number"
                min="0"
                max="1000"
                required
                value={gap}
                onChange={(event) => setSettings({ ...settings, gap: event.target.value })}
              />
            </label>
            <label className={form.field}>
              바깥 여백 (px)
              <input
                type="number"
                min="0"
                max="1000"
                required
                value={margin}
                onChange={(event) => setSettings({ ...settings, margin: event.target.value })}
              />
            </label>
            <label className={form.field}>
              배경색
              <input
                type="color"
                value={settings.background}
                onChange={(event) => setSettings({ ...settings, background: event.target.value })}
              />
            </label>
            <PhotoOutputFields output={output} onChange={setOutput} />
            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={settings.numbered}
                onChange={(event) => setSettings({ ...settings, numbered: event.target.checked })}
              />
              사진마다 번호 표시
            </label>
          </div>
          <p className={form.hint}>
            사진을 2장 이상 선택하세요. 결과는 한 변 16,384px, 전체 1,600만 화소까지 가능해요. JPG는
            픽셀을 유지하며 품질을 조절해요. 1KB는 1,024바이트예요.
          </p>
          {layout && (
            <p className={form.selection} role="status">
              합친 크기 {layout.width} × {layout.height}px
            </p>
          )}
          {layoutError && (
            <p className={form.error} role="alert">
              {layoutError}
            </p>
          )}
          <button
            type="submit"
            className={form.primary}
            disabled={photos.length < 2 || !layout || Boolean(layoutError)}
          >
            합친 사진 미리보기
          </button>
        </fieldset>
      </form>
      <PhotoResult task={task} output={effectiveOutput} name="merged" />
    </div>
  );
}
