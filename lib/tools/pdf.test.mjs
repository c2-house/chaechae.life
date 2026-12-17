import assert from 'node:assert/strict';
import { test } from 'node:test';
import { unzipSync } from 'fflate';
import { PDFDocument } from 'pdf-lib';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { createZip } from '../media/browser.ts';
import { exportPdfs, loadPdf } from '../media/pdf-files.ts';
import { describePages, matchRoster, moveItem, parsePages, splitPlan } from '../media/pdf.ts';

async function documentSource(id, prefix, count) {
  const pdf = await PDFDocument.create();
  for (let number = 1; number <= count; number++) {
    pdf.addPage().drawText(`${prefix} ${number}`, { x: 50, y: 700 });
  }
  return { id, file: new File([await pdf.save()], prefix + '.pdf'), count };
}

const selected = (source, range) =>
  parsePages(range, source.count).map((number) => ({ source: source.id, number }));

async function pageText(data) {
  const loader = getDocument({ data, verbosity: 0 });
  try {
    const pdf = await loader.promise;
    const text = [];
    for (let number = 1; number <= pdf.numPages; number++) {
      const page = await pdf.getPage(number);
      const content = await page.getTextContent();
      text.push(content.items.map((item) => item.str).join(''));
    }
    return text;
  } finally {
    await loader.destroy();
  }
}

test('PDF merge keeps the cover and just the selected lecture pages, including reordered pages', async () => {
  const cover = await documentSource(1, 'cover', 1);
  const lecture = await documentSource(2, 'lecture', 30);
  const pages = [...selected(cover, '1'), ...selected(lecture, '3-5,12')];
  const outputs = await exportPdfs(
    [cover, lecture],
    [
      { pages, name: 'merged.pdf' },
      { pages: moveItem(pages, 0, 2).slice(0, 4), name: 'reordered.pdf' },
    ],
    () => {},
  );
  assert.deepEqual(await pageText(await outputs[0].blob.arrayBuffer()), [
    'cover 1',
    'lecture 3',
    'lecture 4',
    'lecture 5',
    'lecture 12',
  ]);
  assert.deepEqual(await pageText(await outputs[1].blob.arrayBuffer()), [
    'lecture 3',
    'lecture 4',
    'cover 1',
    'lecture 5',
  ]);
});

test('PDF roster matches exact IDs and holds out missing, duplicate and unmatched submissions', () => {
  const sources = ['001_과제.pdf', '003-A.pdf', '003-B.pdf', '004.pdf'].map((name, id) => ({
    file: new File([], name),
    id,
  }));
  const match = matchRoster(sources, '001\n002\n003');
  assert.deepEqual(match.matched, [sources[0]]);
  assert.deepEqual(match.duplicates, ['003']);
  assert.deepEqual(match.missing, ['002']);
  assert.deepEqual(match.extra, ['004.pdf']);
  assert.deepEqual(matchRoster(sources, '004\n01\n001').matched, [sources[3], sources[0]]);
  assert.deepEqual(matchRoster(sources, '01').missing, ['01']);
  assert.deepEqual(matchRoster(sources, '001\n001').matched, []);
});

test('PDF split ZIP reopens as three student PDFs, retaining the final single page', async () => {
  const source = await documentSource(5, 'exam', 5);
  const pages = selected(source, '1-5');
  const plans = splitPlan(pages, 2, '001\n002\n003');
  assert.deepEqual(
    plans.map((plan) => describePages(plan.pages)),
    ['1-2', '3-4', '5'],
  );
  const results = await exportPdfs([source], plans, () => {});
  const archive = await createZip(results);
  const entries = unzipSync(new Uint8Array(await archive.arrayBuffer()));
  assert.deepEqual(Object.keys(entries), ['001.pdf', '002.pdf', '003.pdf']);
  assert.deepEqual(await pageText(entries['001.pdf']), ['exam 1', 'exam 2']);
  assert.deepEqual(await pageText(entries['002.pdf']), ['exam 3', 'exam 4']);
  assert.deepEqual(await pageText(entries['003.pdf']), ['exam 5']);
  assert.throws(() => splitPlan(pages, 2, '001\n002'), /파일은 3개, 학번은 2개/);
  assert.throws(() => splitPlan(pages, 2, '001\n002\n001'), /중복/);
  assert.throws(() => splitPlan(pages, 0), /정수/);
  assert.deepEqual(
    splitPlan(pages, 2, 'a/b\na\\b\nCON').map((plan) => plan.name),
    ['a_b.pdf', 'a_b-2.pdf', '_CON.pdf'],
  );
});

test('PDF selection rejects empty, malformed, repeated, and out-of-bounds ranges and broken files', async () => {
  assert.deepEqual(parsePages('4,1 - 3', 4), [4, 1, 2, 3]);
  for (const range of ['', '0', '2-1', 'a', '1,,2', '1-2,2', '3-10', '1-99999999999'])
    assert.throws(() => parsePages(range, 5));
  await assert.rejects(() => loadPdf(new File(['bad'], 'broken.pdf')), /손상/);
  await assert.rejects(() => loadPdf(new File(['bad'], 'wrong.txt')), /형식/);
});
