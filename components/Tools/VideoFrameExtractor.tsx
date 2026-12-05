'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Archive, ScanLine } from 'lucide-react';
import { createZip, fileStem, formatSize } from '@/lib/media/browser';
import {
  captureFrame,
  extractFrames,
  frameName,
  frameTime,
  planFrames,
} from '@/lib/media/video-frames';
import { BlobImage, DownloadButton, MediaFileInput, useBlobSource } from './MediaControls';
import styles from './ToolForms.module.css';

function VideoSession({ file }: { file: File }) {
  const attachVideoSource = useBlobSource<HTMLVideoElement>(file);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const job = useRef<AbortController | null>(null);
  const [info, setInfo] = useState<{ width: number; height: number; duration: number }>();
  const [ready, setReady] = useState(false);
  const [singleError, setSingleError] = useState('');
  const [rangeError, setRangeError] = useState('');
  const [cancelled, setCancelled] = useState(false);
  const [activity, setActivity] = useState<'single' | 'range' | null>(null);
  const [progress, setProgress] = useState({ completed: 0, total: 0 });
  const [single, setSingle] = useState<{ blob: Blob; name: string; time: number }>();
  const [batch, setBatch] = useState<{
    blob: Blob;
    count: number;
    start: number;
    end: number;
    fps: number;
  }>();
  const attachVideo = useCallback(
    (element: HTMLVideoElement | null) => {
      videoRef.current = element;
      return attachVideoSource(element);
    },
    [attachVideoSource],
  );

  useEffect(() => () => job.current?.abort(), []);

  async function extractCurrentFrame() {
    const video = videoRef.current;
    if (!video || !ready || job.current) return;

    const controller = new AbortController();
    job.current = controller;
    setActivity('single');
    setSingleError('');

    try {
      const time = video.currentTime;
      const blob = await captureFrame(video, controller.signal);
      if (!controller.signal.aborted) {
        setSingle({ blob, name: frameName(file, time), time });
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        setSingleError(error instanceof Error ? error.message : '프레임을 추출할 수 없어요.');
      }
    } finally {
      job.current = null;
      setActivity(null);
    }
  }

  async function extractRange(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!info || job.current) return;

    const fields = new FormData(event.currentTarget);
    const start = Number(fields.get('start'));
    const end = Number(fields.get('end'));
    const fps = Number(fields.get('fps'));
    setRangeError('');
    setCancelled(false);
    let times: number[];
    try {
      times = planFrames(start, end, fps, info.duration);
    } catch (error) {
      setRangeError(error instanceof Error ? error.message : '추출 구간을 확인해 주세요.');
      return;
    }

    const controller = new AbortController();
    job.current = controller;
    setActivity('range');
    setProgress({ completed: 0, total: times.length });

    try {
      const frames = await extractFrames(file, times, controller.signal, (completed) => {
        setProgress({ completed, total: times.length });
      });
      const blob = await createZip(frames, controller.signal);
      if (!controller.signal.aborted) {
        setBatch({ blob, count: frames.length, start, end, fps });
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        setRangeError(error instanceof Error ? error.message : '프레임을 추출할 수 없어요.');
      }
    } finally {
      job.current = null;
      setActivity(null);
    }
  }

  return (
    <div className={styles.videoWorkspace}>
      <section className={styles.panel} aria-labelledby="video-preview">
        <h2 id="video-preview">영상 미리보기</h2>
        <video
          ref={attachVideo}
          className={styles.video}
          aria-label="선택한 영상"
          preload="auto"
          controls
          playsInline
          onLoadedMetadata={(event) => {
            const { duration, videoWidth, videoHeight } = event.currentTarget;
            if (!Number.isFinite(duration) || !videoWidth || !videoHeight || duration <= 0) {
              setSingleError('재생 시간이 있는 동영상 파일을 선택해 주세요.');
              return;
            }
            setInfo({ duration, width: videoWidth, height: videoHeight });
          }}
          onLoadedData={() => setReady(true)}
          onError={() => {
            setInfo(undefined);
            setReady(false);
            setSingleError(
              '이 영상을 재생할 수 없어요. 브라우저에서 재생되는 MP4 또는 WebM을 선택해 주세요.',
            );
          }}
        />
        <p className={styles.selection}>{file.name}</p>
        {info && (
          <p className={styles.hint}>
            {info.width} × {info.height} px · {frameTime(info.duration)} · {formatSize(file.size)}
          </p>
        )}
        <button
          type="button"
          className={styles.primary}
          disabled={!info || !ready || activity !== null}
          onClick={extractCurrentFrame}
        >
          <ScanLine size={18} aria-hidden="true" /> 현재 장면 추출
        </button>
        <p role="status" className="sr-only">
          {activity === 'single'
            ? '장면 추출 중'
            : single && !singleError && `${frameTime(single.time)} 장면 추출 완료`}
        </p>
        {singleError && (
          <p role="alert" className={styles.error}>
            {singleError}
          </p>
        )}
        {single && (
          <div className={styles.videoResult}>
            <div className={styles.panelHeading}>
              <h3>
                {frameTime(single.time)} <span>· {formatSize(single.blob.size)}</span>
              </h3>
              <DownloadButton blob={single.blob} name={single.name}>
                PNG 저장
              </DownloadButton>
            </div>
            <div className={styles.imageWell}>
              <BlobImage blob={single.blob} alt="추출한 영상 장면" />
            </div>
          </div>
        )}
      </section>

      <section className={styles.panel} aria-labelledby="video-range">
        <h2 id="video-range">구간 추출</h2>
        <form className={styles.rangeForm} onSubmit={extractRange}>
          <fieldset disabled={!info || activity !== null} className={styles.fields}>
            <legend className="sr-only">구간 추출 설정</legend>
            <div className={styles.rangeFields}>
              <label className={styles.field}>
                시작 (초)
                <input
                  name="start"
                  type="number"
                  min={0}
                  max={info?.duration}
                  step="any"
                  defaultValue={0}
                  required
                />
              </label>
              <label className={styles.field}>
                종료 (초)
                <input
                  key={info?.duration}
                  name="end"
                  type="number"
                  min={0}
                  max={info?.duration}
                  step="any"
                  defaultValue={info ? Math.min(5, info.duration) : undefined}
                  required
                />
              </label>
            </div>
            <label className={styles.field}>
              초당 추출 장수
              <input name="fps" type="number" min={1} max={30} defaultValue={2} required />
            </label>
            <p className={styles.hint}>
              설정한 간격마다 화면을 저장해요. 최대 120장까지 추출할 수 있어요.
            </p>
            <button type="submit" className={styles.primary}>
              <Archive size={18} aria-hidden="true" /> 구간 추출
            </button>
          </fieldset>
          {activity === 'range' && (
            <div className={styles.progress}>
              <label>
                추출 중 · {progress.completed}/{progress.total}장
                <progress value={progress.completed} max={progress.total} />
              </label>
              <button
                type="button"
                className={styles.button}
                onClick={() => {
                  job.current?.abort();
                  setCancelled(true);
                }}
              >
                취소
              </button>
            </div>
          )}
        </form>
        <p role="status" className={cancelled ? styles.status : 'sr-only'}>
          {cancelled
            ? '추출을 취소했어요.'
            : activity === 'range'
              ? '구간 추출 중'
              : batch && !rangeError && `${batch.count}장 추출 완료`}
        </p>
        {rangeError && (
          <p role="alert" className={styles.error}>
            {rangeError}
          </p>
        )}
        {batch && (
          <div className={styles.videoResult}>
            <div className={styles.panelHeading}>
              <h3>
                추출한 프레임 <span>{batch.count}장</span>
              </h3>
              <DownloadButton blob={batch.blob} name={`${fileStem(file.name)}-frames.zip`}>
                ZIP 저장
              </DownloadButton>
            </div>
            <p className={styles.hint}>
              {frameTime(batch.start)}~{frameTime(batch.end)} · 초당 {batch.fps}장 ·{' '}
              {formatSize(batch.blob.size)}
            </p>
          </div>
        )}
      </section>
    </div>
  );
}

export default function VideoFrameExtractor() {
  const [selection, setSelection] = useState<{ file: File; key: number }>();
  const [error, setError] = useState('');

  function selectVideo(files: File[]) {
    if (files.length !== 1) {
      setError('영상은 한 번에 하나만 선택해 주세요.');
      return;
    }
    setError('');
    setSelection((previous) => ({ file: files[0], key: (previous?.key ?? 0) + 1 }));
  }

  return (
    <div className={styles.tool}>
      <section className={styles.panel} aria-label="영상 선택">
        <MediaFileInput
          label={selection ? '다른 영상 선택' : '영상 선택'}
          accept="video/*,.mp4,.webm,.mov"
          hint="브라우저에서 재생할 수 있는 동영상 · 끌어놓기 가능"
          onFiles={selectVideo}
        />
        <p className={styles.hint}>파일은 기기에서 처리돼요.</p>
        {error && (
          <p role="alert" className={styles.error}>
            {error}
          </p>
        )}
      </section>
      {selection && <VideoSession key={selection.key} file={selection.file} />}
    </div>
  );
}
