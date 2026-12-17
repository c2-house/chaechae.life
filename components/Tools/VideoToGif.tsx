'use client';

import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react';
import { formatSize, MiB } from '@/lib/media/browser';
import { makeGif, planGif, type MaskPercent, type VideoInfo } from '@/lib/media/video-gif';
import { BlobImage, DownloadButton, MediaFileInput, useBlobSource } from './MediaControls';
import styles from './VideoToGif.module.css';
import form from './ToolForms.module.css';
import util from './UtilityTools.module.css';

const maskLabels = { x: '왼쪽', y: '위쪽', width: '너비', height: '높이' } as const;
const initialMask = { x: 0, y: 0, width: 25, height: 20 };
const fields = {
  start: '시작 (초)',
  end: '종료 (초)',
  width: '출력 폭 (px)',
  fps: '초당 프레임 수',
} as const;

function percent(event: PointerEvent<HTMLDivElement>) {
  const rect = event.currentTarget.getBoundingClientRect();
  const scale = (n: number) => Math.max(0, Math.min(100, Math.round(n * 100)));
  return {
    x: scale((event.clientX - rect.left) / rect.width),
    y: scale((event.clientY - rect.top) / rect.height),
  };
}

function GifSession({ file }: { file: File }) {
  const attach = useBlobSource<HTMLVideoElement>(file);
  const video = useRef<HTMLVideoElement | null>(null);
  const bind = useCallback(
    (element: HTMLVideoElement | null) => {
      video.current = element;
      return attach(element);
    },
    [attach],
  );
  const controller = useRef<AbortController | null>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const [info, setInfo] = useState<VideoInfo>();
  const [values, setValues] = useState({ start: '0', end: '', width: '480', fps: '10' });
  const [repeat, setRepeat] = useState(true);
  const [mask, setMask] = useState<MaskPercent>();
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState<number>();
  const [output, setOutput] = useState<{ gif: Blob; poster: Blob }>();
  const [cancelled, setCancelled] = useState(false);
  const busy = progress !== undefined;
  const options = {
    start: parseFloat(values.start),
    end: parseFloat(values.end),
    width: parseFloat(values.width),
    fps: parseFloat(values.fps),
    repeat,
    mask,
  };
  let plan: ReturnType<typeof planGif> | undefined;
  let validation = '';
  if (info) {
    try {
      plan = planGif(info, options);
    } catch (issue) {
      validation = (issue as Error).message;
    }
  }
  useEffect(() => () => controller.current?.abort(), []);
  function clear() {
    setError('');
    setOutput(undefined);
    setCancelled(false);
  }
  function update(key: keyof typeof values, value: string) {
    clear();
    setValues((previous) => ({ ...previous, [key]: value }));
  }
  function moveMask(event: PointerEvent<HTMLDivElement>) {
    if (!drag.current) return;
    const from = drag.current;
    const to = percent(event);
    clear();
    setMask({
      x: Math.min(from.x, to.x),
      y: Math.min(from.y, to.y),
      width: Math.abs(to.x - from.x),
      height: Math.abs(to.y - from.y),
    });
  }
  async function convert() {
    if (!plan || controller.current) return;
    clear();
    setEditing(false);
    video.current?.pause();
    const job = new AbortController();
    controller.current = job;
    setProgress(0);
    try {
      const result = await makeGif(file, options, job.signal, setProgress);
      if (!job.signal.aborted) setOutput(result);
    } catch (error) {
      if (!job.signal.aborted) setError((error as Error).message);
    } finally {
      controller.current = null;
      setProgress(undefined);
    }
  }
  return (
    <section className={form.panel} aria-label="GIF 변환 설정">
      <div
        className={styles.stage}
        style={info ? { maxWidth: Math.min(800, (420 * info.width) / info.height) } : undefined}
      >
        <video
          ref={bind}
          aria-label="원본 동영상"
          playsInline
          controls={!editing}
          muted
          preload="auto"
          onLoadedMetadata={(event) => {
            const { duration, videoWidth: width, videoHeight: height } = event.currentTarget;
            if (
              !width ||
              !height ||
              !Number.isFinite(duration) ||
              duration <= 0 ||
              width * height > 16_000_000 ||
              Math.max(width, height) > 8192
            ) {
              setError(
                '재생 시간이 있는 1,600만 화소 이하, 한 변 8,192px 이하의 영상을 선택하세요.',
              );
              return;
            }
            setInfo({ duration, width, height });
            update('end', String(Math.min(duration, 3)));
          }}
          onError={() => {
            controller.current?.abort();
            setOutput(undefined);
            setInfo(undefined);
            setError(
              '영상을 읽을 수 없어요. 이 브라우저가 재생할 수 있는 MP4 또는 WebM을 선택하세요.',
            );
          }}
        />
        {mask && (
          <div
            className={styles.mask}
            style={{
              left: mask.x + '%',
              top: mask.y + '%',
              width: mask.width + '%',
              height: mask.height + '%',
            }}
          />
        )}
        {editing && (
          <div
            aria-hidden="true"
            className={styles.drag}
            onPointerDown={(e) => {
              drag.current = percent(e);
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={moveMask}
            onLostPointerCapture={() => {
              drag.current = null;
            }}
          />
        )}
      </div>
      <p className={form.hint}>
        {file.name}
        {info &&
          ' · ' + info.width + ' × ' + info.height + 'px · ' + info.duration.toFixed(3) + '초'}
      </p>
      {info && (
        <>
          <fieldset disabled={busy} className={form.fields}>
            <legend className="sr-only">구간과 크기</legend>
            <div className={util.row}>
              <button
                className={form.button}
                onClick={() => update('start', String(video.current?.currentTime ?? 0))}
              >
                현재 화면을 시작으로
              </button>
              <button
                className={form.button}
                onClick={() => update('end', String(video.current?.currentTime ?? 0))}
              >
                현재 화면을 종료로
              </button>
            </div>
            <div className={util.row}>
              {(Object.keys(fields) as (keyof typeof fields)[]).map((key) => (
                <label key={key} className={form.field}>
                  {fields[key]}
                  <input
                    type="number"
                    min={key === 'width' ? 64 : key === 'fps' ? 1 : 0}
                    max={key === 'width' ? 1280 : key === 'fps' ? 30 : info.duration}
                    step={key === 'fps' || key === 'width' ? 1 : 'any'}
                    value={values[key]}
                    onChange={(e) => update(key, e.target.value)}
                  />
                </label>
              ))}
            </div>
            <div className={util.row}>
              <label className={util.checkbox}>
                <input
                  type="checkbox"
                  checked={repeat}
                  onChange={(e) => {
                    clear();
                    setRepeat(e.target.checked);
                  }}
                />
                무한 반복
              </label>
              <label className={util.checkbox}>
                <input
                  type="checkbox"
                  checked={!!mask}
                  onChange={(e) => {
                    clear();
                    setEditing(false);
                    setMask(e.target.checked ? initialMask : undefined);
                  }}
                />
                고정 영역 가리기
              </label>
            </div>
            {mask && (
              <>
                <div className={util.row}>
                  {(Object.keys(maskLabels) as (keyof MaskPercent)[]).map((key) => (
                    <label className={form.field} key={key}>
                      {maskLabels[key]} (%)
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={Number.isFinite(mask[key]) ? mask[key] : ''}
                        onChange={(e) => {
                          clear();
                          setMask({ ...mask, [key]: e.target.valueAsNumber });
                        }}
                      />
                    </label>
                  ))}
                </div>
                <button
                  className={form.button}
                  aria-pressed={editing}
                  onClick={() => {
                    video.current?.pause();
                    setEditing(!editing);
                  }}
                >
                  {editing ? '영역 편집 마치기' : '영상 위에서 직접 지정'}
                </button>
                <p className={form.hint}>
                  {editing ? '영상 위를 드래그한 뒤 편집을 마치세요. ' : ''}같은 위치를 검게 가려요.
                  움직이는 대상은 따라가지 않으니 저장 전 GIF 전체를 확인하세요.
                </p>
              </>
            )}
          </fieldset>
          {validation && (
            <p className={form.error} role="alert">
              {validation}
            </p>
          )}
          {plan && (
            <p className={form.selection}>
              예상 {plan.times.length}프레임 · {values.width} × {plan.height}px
            </p>
          )}
          {busy ? (
            <div className={form.progress}>
              <p role="status">
                변환 중 {progress} / {plan?.times.length}프레임
              </p>
              <progress value={progress} max={plan?.times.length} aria-label="GIF 변환 진행률" />
              <button
                className={form.button}
                onClick={() => {
                  controller.current?.abort();
                  setCancelled(true);
                }}
              >
                변환 취소
              </button>
            </div>
          ) : (
            <button disabled={!plan} onClick={convert} className={form.primary}>
              GIF 만들기
            </button>
          )}
          {cancelled && (
            <p className={form.status} role="status">
              변환을 취소했어요. 다시 시작할 수 있어요.
            </p>
          )}
        </>
      )}
      {error && (
        <p role="alert" className={form.error}>
          {error}
        </p>
      )}
      {output && (
        <div className={form.videoResult}>
          <h2>결과 미리보기</h2>
          <div className={styles.preview}>
            <BlobImage blob={output.gif} alt="변환한 구간 전체 GIF" />
          </div>
          <p role="status" className={form.status}>
            변환 완료 · GIF {formatSize(output.gif.size)} · PNG {formatSize(output.poster.size)}
          </p>
          <div className={util.row}>
            <DownloadButton blob={output.gif} name="clip.gif">
              GIF 저장
            </DownloadButton>
            <DownloadButton blob={output.poster} name="first-frame.png">
              첫 장면 PNG 저장
            </DownloadButton>
          </div>
        </div>
      )}
    </section>
  );
}

export default function VideoToGif() {
  const [source, setSource] = useState<{ file: File; version: number }>();
  const [error, setError] = useState('');
  function select(files: File[]) {
    const file = files[0];
    if (
      files.length !== 1 ||
      !/\.(mp4|webm)$/i.test(file.name) ||
      !file.size ||
      file.size > 512 * MiB
    ) {
      setError('512MB 이하인 MP4 또는 WebM 파일 하나를 선택해 주세요.');
      return;
    }
    setError('');
    setSource((prev) => ({ file, version: (prev?.version ?? 0) + 1 }));
  }
  return (
    <div className={form.tool}>
      <div className={form.panel}>
        <MediaFileInput
          accept="video/mp4,video/webm,.mp4,.webm"
          label="동영상 선택"
          hint="MP4·WebM 512MB 이하 · 최대 1,600만 화소 · 한 변 8,192px"
          onFiles={select}
        />
        <p className={form.hint}>
          출력 폭 64~1,280px · 높이 2,160px 이하 · 초당 1~30장 · 최대 120장, 총 4,800만 화소
        </p>
        {source && (
          <button
            className={form.button}
            onClick={() => {
              setError('');
              setSource(undefined);
            }}
          >
            초기화
          </button>
        )}
        {error && (
          <p role="alert" className={form.error}>
            {error}
          </p>
        )}
      </div>
      {source && <GifSession key={source.version} file={source.file} />}
    </div>
  );
}
