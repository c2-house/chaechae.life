'use client';

import { useEffect, useRef, useState } from 'react';
import type { PDFDocumentLoadingTask, PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
import form from './ToolForms.module.css';
import styles from './PdfTool.module.css';

function PageCanvas({ pdf, number }: { pdf: PDFDocumentProxy; number: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState('미리보기 준비 중…');
  useEffect(() => {
    const element = canvas.current!;
    let render: RenderTask | undefined;
    let stopped = false;
    async function draw() {
      try {
        const page = await pdf.getPage(number);
        if (stopped) return;
        const size = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: Math.min(800 / size.width, 560 / size.height) });
        element.width = Math.ceil(viewport.width);
        element.height = Math.ceil(viewport.height);
        render = page.render({ canvas: element, viewport });
        await render.promise;
        if (!stopped) setStatus('');
        page.cleanup();
      } catch {
        if (!stopped) setStatus('이 쪽을 표시할 수 없어요. 원본에서 내용을 확인하세요.');
      }
    }
    void draw();
    return () => {
      stopped = true;
      render?.cancel();
      element.width = element.height = 0;
    };
  }, [pdf, number]);

  return (
    <>
      <canvas ref={canvas} aria-label={`원본 ${number}쪽 미리보기`} hidden={Boolean(status)} />
      {status && (
        <span role="status" className={form.hint}>
          {status}
        </span>
      )}
    </>
  );
}

export default function PdfPreview({ file, number }: { file: File; number: number }) {
  const [pdf, setPdf] = useState<PDFDocumentProxy>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let stopped = false;
    let loading: PDFDocumentLoadingTask | undefined;
    async function open() {
      try {
        const [viewer, data] = await Promise.all([
          import('pdfjs-dist/legacy/build/pdf.mjs'),
          file.arrayBuffer(),
        ]);
        if (stopped) return;
        viewer.GlobalWorkerOptions.workerSrc = new URL(
          'pdfjs-dist/legacy/build/pdf.worker.min.mjs',
          import.meta.url,
        ).toString();
        loading = viewer.getDocument({
          data,
          useWorkerFetch: false,
          useWasm: false,
          maxImageSize: 32_000_000,
          verbosity: 0,
        });
        const document = await loading.promise;
        if (!stopped) setPdf(document);
      } catch {
        if (!stopped) setFailed(true);
      }
    }
    void open();
    return () => {
      stopped = true;
      void loading?.destroy();
    };
  }, [file]);

  return (
    <figure className={styles.preview}>
      <div>
        {pdf ? (
          <PageCanvas key={number} pdf={pdf} number={number} />
        ) : (
          <span className={form.hint} role="status">
            {failed ? '미리보기를 열 수 없어요. 원본에서 쪽 번호를 확인하세요.' : 'PDF 여는 중…'}
          </span>
        )}
      </div>
      <figcaption className={form.hint}>
        {file.name} · 원본 {number}쪽
      </figcaption>
    </figure>
  );
}
