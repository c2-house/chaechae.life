'use client';

import { useRef, useState, type PointerEvent } from 'react';
import { RotateCw } from 'lucide-react';
import {
  cropPhoto,
  openSource,
  type OutputSettings,
  type SourcePhoto,
} from '@/lib/media/photo-export';
import { cropLayout, outputError, type CropSettings } from '@/lib/media/photo-layout';
import { MediaFileInput, useBlobSource } from './MediaControls';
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

const defaults: CropSettings = { turns: 0, zoom: 1, left: 50, top: 50 };
const initialOutput: OutputSettings = { format: 'jpg', limit: '' };
const presets = {
  profile: { label: '정사각형 프로필', width: '600', height: '600', limit: '' },
  application: { label: '지원서 사진 예시', width: '300', height: '400', limit: '100' },
  passport: { label: '온라인 여권 재발급 권장', width: '413', height: '531', limit: '500' },
};

function CropEditor({
  photo,
  layout,
  settings,
  onChange,
  busy,
}: {
  photo: SourcePhoto;
  layout: ReturnType<typeof cropLayout>;
  settings: CropSettings;
  onChange: (settings: CropSettings) => void;
  busy: boolean;
}) {
  const source = useBlobSource<HTMLImageElement>(photo.blob);
  const pointer = useRef<{ id: number; x: number; y: number } | null>(null);
  const { width, height, crop, scale } = layout;
  const rangeX = width - crop.width;
  const rangeY = height - crop.height;

  function point(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    return {
      x: ((event.clientX - box.left) / box.width) * width,
      y: ((event.clientY - box.top) / box.height) * height,
    };
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    const anchor = pointer.current;
    if (!anchor || anchor.id !== event.pointerId || busy) return;
    const pos = point(event);
    const percent = (distance: number, range: number) =>
      range > 0 ? Math.max(0, Math.min(100, Math.round((distance / range) * 100))) : 50;
    onChange({
      ...settings,
      left: percent(pos.x - anchor.x, rangeX),
      top: percent(pos.y - anchor.y, rangeY),
    });
  }

  return (
    <>
      <div className={form.panelHeading}>
        <h2>
          남길 부분 선택{' '}
          <span>
            원본 {photo.width} × {photo.height}px
          </span>
        </h2>
        <div className={styles.row}>
          <button
            type="button"
            className={form.button}
            onClick={() =>
              onChange({ ...settings, turns: (settings.turns + 1) % 4, left: 50, top: 50 })
            }
          >
            <RotateCw size={18} aria-hidden="true" /> 90° 회전
          </button>
          <button type="button" className={form.button} onClick={() => onChange(defaults)}>
            원본 복원
          </button>
        </div>
      </div>
      <p className={form.hint}>
        밝은 영역만 저장돼요. 테두리 안을 끌거나 아래 슬라이더로 확대와 위치를 조정하세요.
      </p>
      <div
        className={editor.crop}
        style={{
          width: `min(100%, ${(48 * width) / height}vh, 680px)`,
          aspectRatio: `${width}/${height}`,
        }}
        onPointerDown={(event) => {
          if (busy || !event.isPrimary || event.button !== 0) return;
          const pos = point(event);
          event.currentTarget.setPointerCapture(event.pointerId);
          const inside =
            pos.x >= crop.x &&
            pos.x <= crop.x + crop.width &&
            pos.y >= crop.y &&
            pos.y <= crop.y + crop.height;
          pointer.current = {
            id: event.pointerId,
            x: inside ? pos.x - crop.x : crop.width / 2,
            y: inside ? pos.y - crop.y : crop.height / 2,
          };
          move(event);
        }}
        onPointerMove={move}
        onLostPointerCapture={() => {
          pointer.current = null;
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- The crop preview stays in the browser. */}
        <img
          ref={source}
          alt="자르기 전 원본과 남길 영역"
          draggable={false}
          style={{
            width: `${(photo.width / width) * 100}%`,
            height: `${(photo.height / height) * 100}%`,
            transform: `translate(-50%, -50%) rotate(${settings.turns * 90}deg)`,
          }}
        />
        <span
          className={editor.cropWindow}
          style={{
            left: `${(crop.x / width) * 100}%`,
            top: `${(crop.y / height) * 100}%`,
            width: `${(crop.width / width) * 100}%`,
            height: `${(crop.height / height) * 100}%`,
          }}
        />
      </div>
      <div className={form.fieldGrid}>
        <label className={form.field}>
          확대 {Math.round(settings.zoom * 100)}%
          <input
            type="range"
            min="1"
            max="5"
            step="0.01"
            value={settings.zoom}
            onChange={(e) => onChange({ ...settings, zoom: Number(e.target.value) })}
          />
        </label>
        <label className={form.field}>
          가로 위치 {settings.left}%
          <input
            type="range"
            disabled={rangeX < 0.001}
            value={settings.left}
            onChange={(e) => onChange({ ...settings, left: Number(e.target.value) })}
          />
        </label>
        <label className={form.field}>
          세로 위치 {settings.top}%
          <input
            type="range"
            disabled={rangeY < 0.001}
            value={settings.top}
            onChange={(e) => onChange({ ...settings, top: Number(e.target.value) })}
          />
        </label>
      </div>
      {scale > 1 && (
        <p className={form.status} role="status">
          선택한 영역이 목표 크기보다 작아 확대하면 사진이 흐려질 수 있어요.
        </p>
      )}
    </>
  );
}

export default function PhotoSize() {
  const [photo, setPhoto] = useState<SourcePhoto>();
  const [preset, setPreset] = useState('profile');
  const [width, setWidth] = useState(presets.profile.width);
  const [height, setHeight] = useState(presets.profile.height);
  const [settings, setSettings] = useState(defaults);
  const [output, setOutput] = useState(initialOutput);
  const task = usePhotoTask();
  const target = { width: Number(width), height: Number(height) };
  const error = outputError(target);
  const layout = photo && !error && cropLayout(photo, target, settings);

  function selectPreset(value: string) {
    task.clear();
    setPreset(value);
    if (value === 'custom') return;
    const option = presets[value as keyof typeof presets];
    setWidth(option.width);
    setHeight(option.height);
    setOutput({ format: 'jpg', limit: option.limit });
  }

  function load(files: File[]) {
    task.run(async (signal) => {
      if (files.length !== 1) throw new Error('사진을 한 장씩 선택해 주세요.');
      const image = await openSource(files[0], signal);
      signal.throwIfAborted();
      setPhoto(image);
      setSettings(defaults);
    });
  }

  return (
    <div className={form.tool}>
      <form
        className={form.panel}
        onSubmit={(event) => {
          event.preventDefault();
          if (!photo || !layout || task.busy) return;
          task.run((signal) => cropPhoto(photo, target, layout, output, signal));
        }}
      >
        <div className={form.panelHeading}>
          <h2>사진과 제출 조건</h2>
          <button
            type="button"
            className={form.button}
            onClick={() => {
              setPhoto(undefined);
              setSettings(defaults);
              selectPreset('profile');
            }}
          >
            초기화
          </button>
        </div>
        <MediaFileInput
          accept={photoTypes}
          label={photo ? '사진 변경' : '사진 선택'}
          hint={photoLimits}
          disabled={task.busy}
          onFiles={load}
        />
        <fieldset className={form.fields} disabled={task.busy} onChange={task.clear}>
          <legend className="sr-only">저장 규격</legend>
          <div className={form.fieldGrid}>
            <label className={form.field}>
              규격 선택
              <select value={preset} onChange={(e) => selectPreset(e.target.value)}>
                <option value="custom">직접 입력</option>
                {Object.entries(presets).map(([key, option]) => (
                  <option key={key} value={key}>
                    {option.label} · {option.width} × {option.height}
                  </option>
                ))}
              </select>
            </label>
            <label className={form.field}>
              가로 (px)
              <input
                required
                type="number"
                min="1"
                max="16384"
                value={width}
                onChange={(e) => {
                  setPreset('custom');
                  setWidth(e.target.value);
                }}
              />
            </label>
            <label className={form.field}>
              세로 (px)
              <input
                required
                type="number"
                min="1"
                max="16384"
                value={height}
                onChange={(e) => {
                  setPreset('custom');
                  setHeight(e.target.value);
                }}
              />
            </label>
            <PhotoOutputFields
              output={output}
              allowPngLimit
              onChange={(value) => {
                setPreset('custom');
                setOutput(value);
              }}
            />
          </div>
          <p className={form.hint}>
            결과는 한 변 16,384px, 전체 1,600만 화소까지 가능해요. JPG는 품질을 조절하고 PNG는 저장
            후 용량을 비교해요. 1KB는 1,024바이트예요.
          </p>
          {error && (
            <p className={form.error} role="alert">
              {error}
            </p>
          )}
          {photo && layout && (
            <CropEditor
              photo={photo}
              layout={layout}
              settings={settings}
              busy={task.busy}
              onChange={(value) => {
                task.clear();
                setSettings(value);
              }}
            />
          )}
          <button className={form.primary} disabled={!layout} type="submit">
            자른 사진 확인
          </button>
        </fieldset>
      </form>
      <PhotoResult task={task} output={output} name="cropped" />
      <p className={form.hint}>
        온라인 여권 재발급은 413 × 531px을 권장하며 JPG/JPEG 500KB 이하로 제출해요.{' '}
        <a
          className={editor.link}
          href="https://www.passport.go.kr/home/kor/contents.do?menuPos=12"
          rel="noreferrer"
          target="_blank"
        >
          외교부 온라인용 사진파일 안내
        </a>{' '}
        (2026년 12월 17일 확인) ·{' '}
        <a
          className={editor.link}
          href="https://passport.go.kr/home/kor/onlinePhotoVerify/index.do?menuPos=33"
          rel="noreferrer"
          target="_blank"
        >
          외교부 온라인 여권 사진 검증
        </a>
      </p>
    </div>
  );
}
