import { EncryptedPDFError, PDFDocument, type PDFPage as CopiedPage } from 'pdf-lib';
import type { PdfOutput, PdfPage, PdfPlan, PdfSource } from './pdf';

export async function loadPdf(file: File) {
  if (!/\.pdf$/i.test(file.name) && file.type !== 'application/pdf')
    throw new Error('PDF 형식의 파일을 선택하세요.');
  try {
    const data = await file.arrayBuffer();
    const header = new TextDecoder().decode(data.slice(0, 1024));
    if (!header.includes('%PDF-')) throw new Error();
    const document = await PDFDocument.load(data, { throwOnInvalidObject: true });
    if (!document.getPageCount()) throw new Error();
    return document;
  } catch (error) {
    if (error instanceof Error && error.message === new EncryptedPDFError().message)
      throw new Error('암호가 걸려 있어요. 암호를 해제한 PDF를 다시 선택하세요.');
    throw new Error('PDF가 손상됐거나 비어 있어요. 원본을 다시 PDF로 저장한 뒤 선택하세요.');
  }
}

export async function exportPdfs(
  sources: PdfSource[],
  plans: PdfPlan[],
  progress: (completed: number) => void,
) {
  const documents = new Map<number, PDFDocument>();
  const results: PdfOutput[] = [];
  let totalBytes = 0;
  let completed = 0;
  for (const plan of plans) {
    if (!plan.pages.length) throw new Error('저장할 쪽이 없어요.');
    const result = await PDFDocument.create();
    const copies = new Map<PdfPage, CopiedPage>();
    for (const source of sources) {
      const selected = plan.pages.filter((page) => page.source === source.id);
      if (!selected.length) continue;
      const document = documents.get(source.id) ?? (await loadPdf(source.file));
      documents.set(source.id, document);
      const pages = await result.copyPages(
        document,
        selected.map((page) => page.number - 1),
      );
      selected.forEach((page, index) => copies.set(page, pages[index]));
      completed += pages.length;
      progress(completed);
    }
    for (const page of plan.pages) {
      const copy = copies.get(page);
      if (!copy) throw new Error('저장할 쪽을 찾을 수 없어요. 파일과 쪽 번호를 확인하세요.');
      result.addPage(copy);
    }
    const data = await result.save();
    totalBytes += data.byteLength;
    if (totalBytes > 128 * 1024 * 1024)
      throw new Error('결과 파일의 합이 128MiB를 넘어요. 쪽 범위를 줄여 나눠서 저장하세요.');
    results.push({
      name: plan.name,
      blob: new Blob([new Uint8Array(data)], { type: 'application/pdf' }),
    });
  }
  return results;
}
