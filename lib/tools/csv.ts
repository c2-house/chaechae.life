import Papa from 'papaparse';

export const exampleCsv =
  'item_code,record_id,quantity\n00123,123456789012345678,2\n00007,987654321098765432,5';
export const maxCsvBytes = 5 * 1024 * 1024;
export type ColumnKind = 'text' | 'number';
export type SheetInput = { rows: string[][]; header: boolean; kinds: ColumnKind[] };

export function readCsv(bytes: ArrayBuffer, encoding: string, delimiter: string) {
  let content: string;
  try {
    content = new TextDecoder(encoding, { fatal: true }).decode(bytes);
  } catch {
    throw new Error('이 인코딩으로 읽을 수 없어요. 한글이 깨지면 UTF-8과 CP949를 바꿔 보세요.');
  }
  if (!content.trim() || content.includes('\0'))
    throw new Error('내용이 있는 CSV 파일을 선택하세요.');
  const rows: string[][] = [];
  let width = 0;
  Papa.parse<string[]>(content, {
    delimiter,
    skipEmptyLines: true,
    step({ data, errors }, parser) {
      if (errors.length) throw new Error(rows.length + 1 + '행의 따옴표와 구분자를 확인하세요.');
      if (data.some((cell) => cell.length > 32767))
        throw new Error(rows.length + 1 + '행에 엑셀 셀 한도인 32,767자를 넘는 값이 있어요.');
      width = Math.max(width, data.length);
      rows.push(data);
      if (width > 100 || rows.length > 20000 || width * rows.length > 100000) {
        parser.abort();
        throw new Error(
          '한 번에 2만 행, 100열, 총 10만 셀까지 읽을 수 있어요. 파일을 나눠 주세요.',
        );
      }
    },
  });
  if (!rows.length) throw new Error('읽을 데이터가 없어요.');
  return rows.map((row) => row.concat(Array<string>(width - row.length).fill('')));
}

function safeNumber(value: string) {
  if (!/^-?(0|[1-9]\d*)(\.\d+)?$/.test(value)) return false;
  const significant = value.replace(/[-.]/g, '').replace(/^0+/, '');
  const numeric = Number(value);
  return (
    significant.length <= 15 &&
    Number.isFinite(numeric) &&
    (!significant || Math.abs(numeric) >= 2.2250738585072014e-308)
  );
}

export function suggestColumns(rows: string[][], header: boolean): ColumnKind[] {
  const data = header ? rows.slice(1) : rows;
  return rows[0].map((name, column) => {
    if (header && /(?:code|(?:^|_)id$|번호|코드|전화|학번|우편)/i.test(name)) return 'text';
    return data.some((row) => row[column] !== '') &&
      data.every((row) => !row[column] || safeNumber(row[column]))
      ? 'number'
      : 'text';
  });
}

export function numberIssues({ rows, header, kinds }: SheetInput) {
  const issues: string[] = [];
  for (let r = Number(header); r < rows.length; r++) {
    for (let c = 0; c < kinds.length; c++) {
      const value = rows[r][c];
      if (kinds[c] === 'number' && value && !safeNumber(value)) {
        issues.push(r + 1 + '행 ' + (c + 1) + '열');
        if (issues.length === 5) return issues;
      }
    }
  }
  return issues;
}
