'use client';

import Link from 'next/link';
import { useRef, useEffect, useState, useMemo } from 'react';
import {
  exampleCsv,
  numberIssues,
  readCsv,
  suggestColumns,
  maxCsvBytes,
  type ColumnKind,
} from '@/lib/tools/csv';
import { MediaFileInput, DownloadButton } from './MediaControls';
import form from './ToolForms.module.css';
import util from './UtilityTools.module.css';
import styles from './Documents.module.css';

type Output = { blob: Blob; matched: number; count: number };

function CsvSheet({ bytes }: { bytes: ArrayBuffer }) {
  const [encoding, setEncoding] = useState('utf-8');
  const [delimiter, setDelimiter] = useState(',');
  const [header, setHeader] = useState(true);
  const [custom, setCustom] = useState<ColumnKind[]>();
  const [result, setResult] = useState<Output>();
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const worker = useRef<Worker | null>(null);
  useEffect(() => () => worker.current?.terminate(), []);
  const parsed = useMemo(() => {
    try {
      return { rows: readCsv(bytes, encoding, delimiter) };
    } catch (error) {
      return { error: (error as Error).message };
    }
  }, [bytes, encoding, delimiter]);
  const { rows } = parsed;
  const kinds = useMemo(
    () => custom ?? (rows ? suggestColumns(rows, header) : []),
    [custom, rows, header],
  );
  const issues = useMemo(
    () => (rows ? numberIssues({ rows, kinds, header }) : []),
    [rows, kinds, header],
  );
  function reset() {
    worker.current?.terminate();
    worker.current = null;
    setResult(undefined);
    setError('');
    setStatus('');
  }

  function generate() {
    if (!rows || issues.length || worker.current) return;
    reset();
    try {
      const job = new Worker(new URL('../../lib/tools/excel.worker.ts', import.meta.url));
      worker.current = job;
      setStatus('엑셀 파일을 만들고 있어요.');
      job.onmessage = ({ data }) => {
        if (worker.current !== job) return;
        if (data.verifying) {
          setStatus('저장한 파일을 열어 값과 자료형을 확인하고 있어요.');
          return;
        }
        reset();
        if (data.error) setError(data.error);
        else setResult(data);
      };
      job.onerror = () => {
        if (worker.current === job) {
          reset();
          setError('엑셀 변환을 시작하지 못했어요. 다시 시도해 주세요.');
        }
      };
      job.postMessage({ rows, kinds, header });
    } catch {
      reset();
      setError('이 브라우저에서 엑셀 변환을 시작할 수 없어요.');
    }
  }

  return (
    <section className={form.panel} aria-label="변환 설정">
      <div className={util.row}>
        <label className={form.field}>
          인코딩
          <select
            value={encoding}
            onChange={(event) => {
              reset();
              setCustom(undefined);
              setEncoding(event.target.value);
            }}
          >
            <option value="utf-8">UTF-8 (BOM 포함)</option>
            <option value="euc-kr">한국어 CP949 / EUC-KR</option>
          </select>
        </label>
        <label className={form.field}>
          구분자
          <select
            value={delimiter}
            onChange={(event) => {
              reset();
              setCustom(undefined);
              setDelimiter(event.target.value);
            }}
          >
            <option value=",">쉼표 (,)</option>
            <option value={'\t'}>탭</option>
            <option value=";">세미콜론</option>
            <option value="|">세로줄 (|)</option>
          </select>
        </label>
        <label className={util.checkbox}>
          <input
            type="checkbox"
            checked={header}
            onChange={(event) => {
              reset();
              setCustom(undefined);
              setHeader(event.target.checked);
            }}
          />
          첫 행은 제목
        </label>
      </div>
      {parsed.error && (
        <p className={form.error} role="alert">
          {parsed.error}
        </p>
      )}
      {rows && (
        <>
          <h2>
            미리보기{' '}
            <span className={form.hint}>
              데이터 {rows.length - Number(header)}행 · {kinds.length}열
            </span>
          </h2>
          <p className={form.hint}>
            처음 10행을 보여줘요. 코드·주문번호는 텍스트로 두세요. 원본에서 이미 사라진 숫자는
            복구할 수 없어요.
          </p>
          <div className={styles.table} tabIndex={0} role="region" aria-label="CSV 미리보기">
            <table>
              <thead>
                <tr>
                  {kinds.map((kind, c) => (
                    <th key={c} scope="col">
                      <label className={form.field}>
                        {header && rows[0][c] ? rows[0][c] : c + 1 + '열'}
                        <select
                          value={kind}
                          onChange={(e) => {
                            reset();
                            const next = [...kinds];
                            next[c] = e.target.value as ColumnKind;
                            setCustom(next);
                          }}
                        >
                          <option value="text">텍스트</option>
                          <option value="number">숫자</option>
                        </select>
                      </label>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.slice(Number(header), 10 + Number(header)).map((row, r) => (
                  <tr key={r}>
                    {row.map((value, c) => (
                      <td key={c}>{value}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {rows.length === Number(header) && (
            <p role="alert" className={form.error}>
              제목 아래 데이터가 없어요. 첫 행 설정을 확인해 주세요.
            </p>
          )}
          {issues.length > 0 && (
            <p role="alert" className={form.error}>
              {issues.join(', ')}에 앞자리 0, 15자리 초과 숫자 또는 숫자로 읽을 수 없는 값이 있어요.
              해당 열을 텍스트로 바꿔 주세요. 최대 5곳까지 표시해요.
            </p>
          )}
          <div className={util.row}>
            <button
              className={form.primary}
              disabled={!!status || !!issues.length || rows.length === Number(header)}
              onClick={generate}
            >
              엑셀 파일 만들기
            </button>
            {status && (
              <button className={form.button} onClick={reset}>
                변환 취소
              </button>
            )}
          </div>
          {status && (
            <p role="status" className={form.status}>
              {status}
            </p>
          )}
          {error && (
            <p role="alert" className={form.error}>
              {error}
            </p>
          )}
          {result && (
            <>
              <p role="status" className={form.status}>
                저장한 파일을 다시 열어 데이터 {result.count}행을 확인했어요. 텍스트 값{' '}
                {result.matched}개가 원문과 일치해요.
              </p>
              <DownloadButton blob={result.blob} name="converted.xlsx">
                XLSX 저장
              </DownloadButton>
            </>
          )}
        </>
      )}
    </section>
  );
}

export default function CsvToExcel() {
  const [source, setSource] = useState<{ name: string; bytes: ArrayBuffer; id: number }>();
  const [error, setError] = useState('');
  const version = useRef(0);
  useEffect(
    () => () => {
      version.current++;
    },
    [],
  );
  function clear() {
    version.current++;
    setSource(undefined);
    setError('');
  }
  async function load(files: File[]) {
    const [file] = files;
    if (
      files.length !== 1 ||
      !/\.(csv|tsv|txt)$/i.test(file.name) ||
      file.size > maxCsvBytes ||
      !file.size
    ) {
      setError('5MB 이하의 비어 있지 않은 CSV, TSV, TXT 파일 하나를 선택하세요.');
      return;
    }
    clear();
    const id = version.current;
    try {
      const bytes = await file.arrayBuffer();
      if (version.current === id) setSource({ name: file.name, bytes, id });
    } catch {
      if (version.current === id) setError('파일을 읽을 수 없어요. 다시 선택하세요.');
    }
  }
  return (
    <div className={form.tool}>
      <div className={form.panel}>
        <MediaFileInput
          accept=".csv,.tsv,.txt"
          label="CSV 파일 선택"
          hint="최대 5MB · 2만 행 · 100열 · 총 10만 셀"
          onFiles={load}
        />
        <div className={util.row}>
          <button
            className={form.button}
            onClick={() => {
              clear();
              setSource({
                name: 'identifier-sample.csv',
                bytes: new TextEncoder().encode(exampleCsv).buffer,
                id: version.current,
              });
            }}
          >
            예제 불러오기
          </button>
          {source && (
            <button className={form.button} onClick={clear}>
              초기화
            </button>
          )}
        </div>
        {error && (
          <p role="alert" className={form.error}>
            {error}
          </p>
        )}
        {source && <p className={form.selection}>{source.name}</p>}
      </div>
      {source && <CsvSheet key={source.id} bytes={source.bytes} />}
      <Link className={styles.reference} href="/blog/excel-csv-keep-identifiers">
        엑셀에서 CSV의 앞자리 0과 긴 번호를 지키는 방법
      </Link>
    </div>
  );
}
