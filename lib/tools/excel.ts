import writeXlsxFile from 'write-excel-file/universal-single-thread';
import { readSheet } from 'read-excel-file/universal-single-thread';
import type { SheetInput } from './csv';

export async function checkedWorkbook({ rows, header, kinds }: SheetInput, onVerify: () => void) {
  const data = rows.map((row, r) =>
    row.map((value, c) => {
      if (header && r === 0) return { type: String, value, fontWeight: 'bold' as const };
      if (!value) return null;
      return kinds[c] === 'number' ? Number(value) : value;
    }),
  );
  const columns = kinds.map((_, c) => ({
    width: Math.min(50, Math.max(12, ...rows.slice(0, 100).map((row) => row[c].length + 3))),
  }));
  const blob = await writeXlsxFile(data, { columns }).toBlob();
  onVerify();
  const result = await readSheet(blob, { trim: false });
  if (result.length !== rows.length)
    throw new Error('저장한 행 수가 원본과 달라요. 마지막 빈 행과 구분자를 확인하세요.');
  let matched = 0;
  for (const [r, row] of rows.entries()) {
    for (const [c, value] of row.entries()) {
      const numeric = (!header || r > 0) && kinds[c] === 'number';
      const expected = numeric && value ? Number(value) : value;
      if ((result[r][c] ?? '') !== expected)
        throw new Error(
          r + 1 + '행 ' + (c + 1) + '열의 저장값이 원본과 달라요. 해당 값을 확인하세요.',
        );
      if (!numeric && r >= Number(header) && value) matched++;
    }
  }
  return { blob, matched, count: result.length - Number(header) };
}
