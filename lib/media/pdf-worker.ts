import { exportPdfs, loadPdf } from './pdf-files';
import { maxPdfFiles, maxPdfMiB, maxPdfPages, type PdfPlan, type PdfSource } from './pdf';

export type PdfTask =
  | { action: 'read'; sources: PdfSource[]; files: File[]; firstId: number }
  | { action: 'export'; sources: PdfSource[]; plans: PdfPlan[] };

async function readFiles({ files, sources, firstId }: Extract<PdfTask, { action: 'read' }>) {
  const added: PdfSource[] = [];
  const errors: string[] = [];
  let bytes = sources.reduce((total, source) => total + source.file.size, 0);
  let pages = sources.reduce((total, source) => total + source.count, 0);
  for (const [index, file] of files.entries()) {
    if (sources.length + added.length >= maxPdfFiles) {
      errors.push(`최대 ${maxPdfFiles}개까지만 추가할 수 있어요.`);
      break;
    }
    self.postMessage({ progress: `PDF 확인 중… ${index + 1} / ${files.length}` });
    try {
      if (bytes + file.size > maxPdfMiB * 1024 * 1024)
        throw new Error(`원본 파일의 합이 ${maxPdfMiB}MiB를 넘어요. 파일을 나눠서 선택하세요.`);
      const count = (await loadPdf(file)).getPageCount();
      if (pages + count > maxPdfPages)
        throw new Error(`총 ${maxPdfPages}쪽까지 처리해요. 쪽 수를 줄여 주세요.`);
      added.push({ id: firstId + index, file, range: count === 1 ? '1' : `1-${count}`, count });
      bytes += file.size;
      pages += count;
    } catch (error) {
      errors.push(
        `${file.name} · ${error instanceof Error ? error.message : '파일을 읽을 수 없어요.'}`,
      );
    }
  }
  self.postMessage({ added, errors });
}

self.onmessage = async ({ data }: MessageEvent<PdfTask>) => {
  try {
    if (data.action === 'read') {
      await readFiles(data);
      return;
    }
    const total = data.plans.reduce((sum, plan) => sum + plan.pages.length, 0);
    const outputs = await exportPdfs(data.sources, data.plans, (completed) =>
      self.postMessage({ progress: `PDF 만드는 중… ${completed} / ${total}쪽` }),
    );
    self.postMessage({ outputs });
  } catch (error) {
    self.postMessage({
      errors: [
        error instanceof Error ? error.message : 'PDF를 처리할 수 없어요. 파일을 확인하세요.',
      ],
    });
  }
};
