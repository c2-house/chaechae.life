'use client';

import { useState, type FormEvent } from 'react';
import { Archive, ArrowDown, ArrowRight, ImageDown } from 'lucide-react';
import { createZip, downloadBlob, formatSize, MiB } from '@/lib/media/browser';
import {
  imageFormats,
  resizeImage,
  type ImageFormat,
  type ResizedImage,
} from '@/lib/media/resize-image';
import { BlobImage, DownloadButton, MediaFileInput } from './MediaControls';
import styles from './ToolForms.module.css';

const maxFiles = 20;
const maxFileBytes = 30 * MiB;
const defaultMaxEdge = 1600;
const acceptedImages = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];

function ImageComparison({ result }: { result: ResizedImage }) {
  const { file, original, output, blob, targetBytes } = result;

  return (
    <div className={styles.comparison}>
      <div className={styles.comparisonGrid}>
        <figure>
          <figcaption>
            <strong>원본</strong>
            <span>
              {original.width} × {original.height} px · {formatSize(file.size)}
            </span>
          </figcaption>
          <div className={styles.imageWell}>
            <BlobImage blob={file} alt="변환 전 미리보기" />
          </div>
        </figure>
        <figure>
          <figcaption>
            <strong>변환 결과</strong>
            <span>
              {output.width} × {output.height} px · {formatSize(blob.size)}
            </span>
          </figcaption>
          <div className={styles.imageWell}>
            <BlobImage blob={blob} alt="변환 후 미리보기" />
          </div>
        </figure>
      </div>
      {targetBytes !== undefined && blob.size > targetBytes && (
        <p className={styles.hint}>목표 용량에 도달하지 못했어요.</p>
      )}
    </div>
  );
}

export default function ImageResizer() {
  const [files, setFiles] = useState<File[]>([]);
  const [results, setResults] = useState<ResizedImage[]>([]);
  const [selected, setSelected] = useState(0);
  const [errors, setErrors] = useState<string[]>([]);
  const [zipError, setZipError] = useState('');
  const [progress, setProgress] = useState(0);
  const [working, setWorking] = useState<'images' | 'zip' | null>(null);

  function selectFiles(nextFiles: File[]) {
    if (nextFiles.length > maxFiles) {
      setErrors([`한 번에 ${maxFiles}장까지 선택할 수 있어요.`]);
      return;
    }

    setFiles(nextFiles);
    setResults([]);
    setSelected(0);
    setErrors([]);
    setZipError('');
  }

  async function convert(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!files.length || working) return;

    const fields = new FormData(event.currentTarget);
    const format = fields.get('format');
    if (format !== 'jpg' && format !== 'webp') return;
    const maxEdge = Number(fields.get('maxEdge') || defaultMaxEdge);
    const target = fields.get('target');
    const targetBytes = target ? Number(target) * 1024 : undefined;

    setWorking('images');
    setErrors([]);
    setZipError('');
    setResults([]);
    setProgress(0);
    setSelected(0);
    const converted: ResizedImage[] = [];
    const failed: string[] = [];

    try {
      for (const [index, file] of files.entries()) {
        try {
          if (file.size > maxFileBytes) throw new Error('파일 크기가 30 MB를 넘어요.');
          const supported =
            acceptedImages.includes(file.type) || /\.(jpe?g|png|webp|avif)$/i.test(file.name);
          if (!supported) throw new Error('JPG, PNG, WebP, AVIF 이미지를 선택해 주세요.');
          converted.push(await resizeImage(file, { maxEdge, format, targetBytes }));
        } catch (error) {
          failed.push(
            `${file.name} · ${
              error instanceof Error ? error.message : '이미지를 변환할 수 없어요.'
            }`,
          );
        }
        setProgress(index + 1);
      }
    } finally {
      setResults(converted);
      setErrors(failed);
      setWorking(null);
    }
  }

  async function saveZip() {
    setWorking('zip');
    setZipError('');
    try {
      const zip = await createZip(
        results.map(({ blob, name }, index) => ({
          blob,
          name: `${String(index + 1).padStart(2, '0')}-${name}`,
        })),
      );
      downloadBlob(zip, 'resized-images.zip');
    } catch (error) {
      setZipError(error instanceof Error ? error.message : 'ZIP 파일을 만들 수 없어요.');
    } finally {
      setWorking(null);
    }
  }

  const activeResult = results[selected];

  return (
    <div className={styles.tool}>
      <form className={styles.panel} onSubmit={convert}>
        <MediaFileInput
          accept={[...acceptedImages, '.jpg', '.jpeg', '.png', '.webp', '.avif'].join(',')}
          label={files.length ? '다른 이미지 선택' : '이미지 선택'}
          hint="JPG, PNG, WebP, AVIF · 최대 20장, 한 장당 30 MB · 끌어놓기 가능"
          multiple
          disabled={working !== null}
          onFiles={selectFiles}
        />
        {files.length > 0 && (
          <p className={styles.selection} role="status">
            {files.length}장 선택 · {files[0].name}
            {files.length > 1 ? ` 외 ${files.length - 1}장` : ''}
          </p>
        )}
        <fieldset
          disabled={working !== null}
          className={styles.fields}
          aria-describedby="image-settings-tip"
        >
          <legend>변환 설정</legend>
          <p id="image-settings-tip" className={styles.hint}>
            잘 모르겠다면 기본값 1,600px로 바로 줄여 보세요. 목표 용량은 제출처에 파일 크기 제한이
            있을 때만 입력하세요.
          </p>
          <div className={styles.fieldGrid}>
            <label className={styles.field}>
              긴 변 최대 크기 (px)
              <input
                name="maxEdge"
                type="number"
                min={1}
                max={4096}
                defaultValue={defaultMaxEdge}
                placeholder="기본 1600"
              />
            </label>
            <label className={styles.field}>
              장당 목표 용량 (KB)
              <input name="target" type="number" min={1} max={30720} placeholder="선택 사항" />
            </label>
            <label className={styles.field}>
              저장 형식
              <select name="format" defaultValue="jpg">
                {Object.keys(imageFormats).map((format) => (
                  <option key={format} value={format}>
                    {format === 'jpg' ? 'JPG' : 'WebP'}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <p className={styles.hint}>
            가로·세로 중 긴 쪽을 기준으로 비율을 유지해 줄여요. 작은 사진은 확대하지 않아요. 목표
            용량에 맞추려면 화질과 크기를 더 낮출 수 있어요. JPG의 투명 영역은 흰색으로 저장돼요.
          </p>
          <button type="submit" className={styles.primary} disabled={!files.length}>
            <ImageDown size={18} aria-hidden="true" /> 이미지 줄이기
          </button>
        </fieldset>
        <p className={styles.hint}>파일은 기기에서 처리돼요.</p>
        <div role="status">
          {working === 'images' && (
            <p className={styles.status}>
              변환 중 · {progress}/{files.length}장
            </p>
          )}
          {working !== 'images' && results.length > 0 && (
            <p className="sr-only">{results.length}장 변환 완료</p>
          )}
        </div>
        {errors.length > 0 && (
          <ul role="alert" className={styles.error}>
            {errors.map((error, index) => (
              <li key={`${index}-${error}`}>{error}</li>
            ))}
          </ul>
        )}
      </form>

      {activeResult && (
        <section className={styles.panel} aria-labelledby="image-results">
          <div className={styles.panelHeading}>
            <h2 id="image-results">
              변환 결과 <span>{results.length}장</span>
            </h2>
            {results.length > 1 && (
              <button
                type="button"
                className={styles.button}
                disabled={working !== null}
                onClick={saveZip}
              >
                <Archive size={17} aria-hidden="true" />{' '}
                {working === 'zip' ? 'ZIP 만드는 중…' : '전체 ZIP 저장'}
              </button>
            )}
          </div>
          {zipError && (
            <p role="alert" className={styles.error}>
              {zipError}
            </p>
          )}
          <ul className={styles.results}>
            {results.map((result, index) => (
              <li key={index} className={styles.resultRow}>
                <button
                  type="button"
                  className={styles.resultChoice}
                  aria-pressed={index === selected}
                  onClick={() => setSelected(index)}
                >
                  <span>{result.file.name}</span>
                  <span className={styles.resultSizes}>
                    {formatSize(result.file.size)} <ArrowRight size={13} aria-label="에서" />{' '}
                    {formatSize(result.blob.size)}
                  </span>
                </button>
                <DownloadButton blob={result.blob} name={result.name} label={`${result.name} 저장`}>
                  저장
                </DownloadButton>
              </li>
            ))}
          </ul>
          <div className={styles.comparisonTitle}>
            <ArrowDown size={16} aria-hidden="true" /> {activeResult.file.name} 전후 비교
          </div>
          <ImageComparison result={activeResult} />
        </section>
      )}
    </div>
  );
}
