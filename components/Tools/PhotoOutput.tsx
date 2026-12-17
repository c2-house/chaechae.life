'use client';

import { useEffect, useRef, useState } from 'react';
import type { OutputSettings } from '@/lib/media/photo-export';
import type { CleanPhoto } from '@/lib/media/photo-privacy';
import { BlobImage, DownloadButton } from './MediaControls';
import form from './ToolForms.module.css';
import styles from './UtilityTools.module.css';

export const photoTypes = 'image/jpeg,image/png,image/webp';
export const photoLimits = 'JPG, PNG, WebP · 장당 32MB, 3,200만 화소, 한 변 16,384px까지';

export function usePhotoTask() {
  const current = useRef<AbortController | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState<CleanPhoto>();

  useEffect(() => () => current.current?.abort(), []);

  function clear() {
    current.current?.abort();
    current.current = null;
    setResult(undefined);
    setError('');
    setMessage('');
  }

  async function run(
    work: (signal: AbortSignal, report: (message: string) => void) => Promise<CleanPhoto | void>,
  ) {
    clear();
    const controller = new AbortController();
    current.current = controller;
    const { signal } = controller;
    const report = (text: string) => {
      if (!signal.aborted) setMessage(text);
    };
    report('사진을 처리하고 있어요.');
    try {
      const photo = await work(signal, report);
      if (!signal.aborted && photo) setResult(photo);
    } catch (cause) {
      if (!signal.aborted)
        setError(cause instanceof Error ? cause.message : '사진을 처리할 수 없어요.');
    } finally {
      if (!signal.aborted) {
        current.current = null;
        setMessage('');
      }
    }
  }

  return { run, clear, busy: Boolean(message), message, error, result };
}

export function PhotoOutputFields({
  output,
  onChange,
  allowPngLimit = false,
}: {
  output: OutputSettings;
  onChange: (settings: OutputSettings) => void;
  allowPngLimit?: boolean;
}) {
  return (
    <>
      <label className={form.field}>
        저장 형식
        <select
          value={output.format}
          onChange={(e) =>
            onChange({ ...output, format: e.target.value === 'png' ? 'png' : 'jpg' })
          }
        >
          <option value="jpg">JPG</option>
          <option value="png">PNG</option>
        </select>
      </label>
      {(output.format === 'jpg' || allowPngLimit) && (
        <label className={form.field}>
          용량 한도 (KB)
          <input
            type="number"
            min="1"
            max="131072"
            value={output.limit}
            placeholder="선택 사항"
            onChange={(e) => onChange({ ...output, limit: e.target.value })}
          />
        </label>
      )}
    </>
  );
}

export function PhotoResult({
  task,
  output,
  name,
}: {
  task: ReturnType<typeof usePhotoTask>;
  output: OutputSettings;
  name: string;
}) {
  const { result, message, error, clear } = task;
  const label = result?.blob.type === 'image/jpeg' ? 'JPG' : 'PNG';
  const overLimit = result && output.limit && result.blob.size > Number(output.limit) * 1024;
  return (
    <>
      {message && (
        <div className={styles.row}>
          <p role="status" className={form.status}>
            {message}
          </p>
          <button type="button" className={form.button} onClick={clear}>
            취소
          </button>
        </div>
      )}
      {error && (
        <p className={form.error} role="alert">
          {error}
        </p>
      )}
      {result && (
        <section className={form.panel} aria-label="저장할 사진">
          <div className={form.panelHeading}>
            <h2>저장 미리보기</h2>
            <DownloadButton blob={result.blob} name={`${name}.${output.format}`}>
              {label} 저장
            </DownloadButton>
          </div>
          <p className={form.selection} role="status">
            {result.width} × {result.height}px 크기 일치 · {label} 형식 일치 ·{' '}
            {result.blob.size.toLocaleString('ko-KR')}바이트 ({(result.blob.size / 1024).toFixed(2)}
            KB)
            {output.limit && ` · ${output.limit}KB 한도 ${overLimit ? '초과' : '이내'}`}
          </p>
          {overLimit && (
            <p className={form.error} role="alert">
              {output.format === 'png'
                ? '용량을 줄이려면 JPG를 선택해 다시 확인하세요.'
                : 'JPG 품질을 낮춰도 용량 한도를 넘어요. 픽셀 크기는 입력한 값대로 유지했어요.'}
            </p>
          )}
          <BlobImage blob={result.blob} alt="저장 파일 미리보기" />
        </section>
      )}
    </>
  );
}
