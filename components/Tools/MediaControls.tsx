'use client';

import { useCallback, useId, useState } from 'react';
import { Download, Upload } from 'lucide-react';
import clsx from 'clsx';
import { downloadBlob } from '@/lib/media/browser';
import styles from './ToolForms.module.css';

export function MediaFileInput({
  accept,
  label,
  hint,
  disabled,
  multiple,
  onFiles,
}: {
  accept: string;
  label: string;
  hint: string;
  disabled?: boolean;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
}) {
  const hintId = useId();
  const [dragging, setDragging] = useState(false);

  return (
    <div
      className={clsx(styles.upload, dragging && styles.dragging)}
      onDragOver={(event) => {
        if (!event.dataTransfer.types.includes('Files')) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = disabled ? 'none' : 'copy';
        if (!disabled) setDragging(true);
      }}
      onDragLeave={(event) => {
        if (
          !(event.relatedTarget instanceof Node) ||
          !event.currentTarget.contains(event.relatedTarget)
        ) {
          setDragging(false);
        }
      }}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        const files = Array.from(event.dataTransfer.files);
        if (!disabled && files.length) onFiles(files);
      }}
    >
      <label className={styles.uploadLabel}>
        <input
          type="file"
          accept={accept}
          multiple={multiple}
          disabled={disabled}
          aria-describedby={hintId}
          onChange={(event) => {
            const files = Array.from(event.currentTarget.files ?? []);
            event.currentTarget.value = '';
            if (files.length) onFiles(files);
          }}
        />
        <span className={styles.uploadButton}>
          <Upload size={19} aria-hidden="true" /> {label}
        </span>
      </label>
      <p id={hintId} className={styles.hint}>
        {hint}
      </p>
    </div>
  );
}

export function useBlobSource<T extends HTMLImageElement | HTMLVideoElement>(blob: Blob) {
  return useCallback(
    (element: T | null) => {
      if (!element) return;
      const url = URL.createObjectURL(blob);
      element.src = url;
      return () => URL.revokeObjectURL(url);
    },
    [blob],
  );
}

export function BlobImage({ blob, alt }: { blob: Blob; alt: string }) {
  const source = useBlobSource<HTMLImageElement>(blob);

  // eslint-disable-next-line @next/next/no-img-element -- Blob previews stay in the browser.
  return <img ref={source} alt={alt} decoding="async" className={styles.previewImage} />;
}

export function DownloadButton({
  blob,
  name,
  children,
  label,
}: {
  blob: Blob;
  name: string;
  children: React.ReactNode;
  label?: string;
}) {
  return (
    <button
      type="button"
      className={styles.button}
      aria-label={label}
      onClick={() => downloadBlob(blob, name)}
    >
      <Download size={17} aria-hidden="true" /> {children}
    </button>
  );
}
