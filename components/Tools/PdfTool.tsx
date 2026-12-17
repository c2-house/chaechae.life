'use client';

import { useEffect, useRef, useState } from 'react';
import { createZip, downloadBlob, formatSize } from '@/lib/media/browser';
import {
  describePages,
  matchRoster,
  maxPdfFiles,
  maxPdfMiB,
  maxPdfPages,
  moveItem,
  parsePages,
  splitPlan,
  type PdfOutput,
  type PdfPage,
  type PdfPlan,
  type PdfSource,
} from '@/lib/media/pdf';
import type { PdfTask } from '@/lib/media/pdf-worker';
import { DownloadButton, MediaFileInput } from './MediaControls';
import PdfPreview from './PdfPreview';
import form from './ToolForms.module.css';
import styles from './PdfTool.module.css';
import utility from './UtilityTools.module.css';

type PdfResponse = {
  progress?: string;
  errors?: string[];
  added?: PdfSource[];
  outputs?: PdfOutput[];
};

function selectedPages(source: PdfSource) {
  try {
    const pages = parsePages(source.range, source.count).map((number) => ({
      source: source.id,
      number,
    }));
    return { pages, error: '' };
  } catch (error) {
    return { pages: [], error: (error as Error).message };
  }
}

function planFiles(
  pages: PdfPage[],
  merge: boolean,
  size?: string,
  roster?: string,
): { plans: PdfPlan[]; error: string } {
  if (!pages.length)
    return { plans: [], error: '저장할 쪽이 없어요. 쪽 번호와 명단을 확인하세요.' };
  if (size === undefined) {
    return { plans: [{ name: merge ? 'merged.pdf' : 'pages.pdf', pages }], error: '' };
  }
  try {
    return { plans: splitPlan(pages, Number(size), roster), error: '' };
  } catch (error) {
    return { plans: [], error: (error as Error).message };
  }
}

export default function PdfTool({ mode }: { mode: 'merge' | 'split' }) {
  const merge = mode === 'merge';
  const [sources, setSources] = useState<PdfSource[]>([]);
  const [groups, setGroups] = useState(false);
  const [size, setSize] = useState('2');
  const [byStudent, setByStudent] = useState(false);
  const [roster, setRoster] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [edited, setEdited] = useState<PdfPage[]>();
  const [selected, setSelected] = useState(0);
  const [progress, setProgress] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const [outputs, setOutputs] = useState<PdfOutput[]>([]);
  const nextId = useRef(0);
  const worker = useRef<Worker | null>(null);
  const archive = useRef<AbortController | null>(null);
  const busy = Boolean(progress);
  const matching = merge && byStudent;
  const match = matching ? matchRoster(sources, roster) : null;
  const requiresConfirmation = Boolean(
    match && (match.missing.length || match.duplicates.length || match.extra.length),
  );
  const ordered = match?.matched ?? sources;
  const selections = new Map(sources.map((source) => [source.id, selectedPages(source)]));
  const badRange = ordered.some((source) => selections.get(source.id)?.error);
  const pages = edited ?? ordered.flatMap((source) => selections.get(source.id)!.pages);
  const page = pages[selected];
  const preview = sources.find((source) => source.id === page?.source);
  const { plans, error } = planFiles(
    pages,
    merge,
    groups ? size : undefined,
    byStudent ? roster : undefined,
  );

  useEffect(
    () => () => {
      worker.current?.terminate();
      archive.current?.abort();
    },
    [],
  );

  function invalidate() {
    setOutputs([]);
    setErrors([]);
  }

  function resetOrder() {
    invalidate();
    setEdited(undefined);
    setSelected(0);
    setConfirmed(false);
  }

  function changeSources(next: PdfSource[]) {
    resetOrder();
    setSources(next);
  }

  function cancel() {
    worker.current?.terminate();
    worker.current = null;
    archive.current?.abort();
    archive.current = null;
    setProgress('');
  }

  function reset() {
    cancel();
    changeSources([]);
    setRoster('');
    setByStudent(false);
    setGroups(false);
    setSize('2');
  }

  function start(task: PdfTask) {
    if (worker.current || archive.current) return;
    setProgress(task.action === 'read' ? 'PDF 읽는 중…' : 'PDF 만드는 중…');
    setErrors([]);
    try {
      const job = new Worker(new URL('../../lib/media/pdf-worker.ts', import.meta.url));
      worker.current = job;
      job.onmessage = ({ data }: MessageEvent<PdfResponse>) => {
        if (worker.current !== job) return;
        if (data.progress) {
          setProgress(data.progress);
          return;
        }
        cancel();
        if (data.added?.length) changeSources([...task.sources, ...data.added]);
        if (data.outputs) setOutputs(data.outputs);
        if (data.errors) setErrors(data.errors);
      };
      job.onerror = () => {
        if (worker.current !== job) return;
        cancel();
        setErrors(['PDF를 처리하지 못했어요. 페이지를 새로 열거나 파일 크기를 줄여 보세요.']);
      };
      job.postMessage(task);
    } catch {
      cancel();
      setErrors(['PDF 처리 도구를 시작할 수 없어요. 브라우저를 업데이트한 뒤 다시 시도하세요.']);
    }
  }

  async function saveZip() {
    if (worker.current || archive.current) return;
    const controller = new AbortController();
    archive.current = controller;
    setErrors([]);
    setProgress('ZIP으로 묶는 중…');
    try {
      const zip = await createZip(outputs, controller.signal);
      if (!controller.signal.aborted) downloadBlob(zip, 'pages.zip');
    } catch {
      if (!controller.signal.aborted)
        setErrors(['ZIP을 만들지 못했어요. PDF를 개별 저장하거나 쪽 수를 줄여 보세요.']);
    } finally {
      if (archive.current === controller) cancel();
    }
  }

  function editPages(next: PdfPage[], index: number) {
    invalidate();
    setEdited(next);
    setSelected(Math.max(0, Math.min(index, next.length - 1)));
  }

  function allowMove(index: number) {
    return pages[index] && (!matching || page.source === pages[index].source);
  }

  return (
    <div className={form.tool}>
      <section className={form.panel} aria-label="원본 PDF">
        <div className={form.panelHeading}>
          <h2>{merge ? '합칠 PDF' : '분할할 PDF'}</h2>
          {(busy || sources.length > 0 || errors.length > 0) && (
            <button type="button" className={form.button} onClick={reset}>
              초기화
            </button>
          )}
        </div>
        <MediaFileInput
          accept=".pdf,application/pdf"
          multiple={merge}
          disabled={busy || sources.length >= maxPdfFiles}
          label={merge ? 'PDF 추가' : sources.length ? 'PDF 바꾸기' : 'PDF 선택'}
          hint={`${
            merge ? '최대 ' + maxPdfFiles + '개' : '파일 1개'
          } · 원본 합계 ${maxPdfMiB}MiB, ${maxPdfPages}쪽 이하 · 결과 합계 128MiB 이하`}
          onFiles={(files) => {
            if (!merge && files.length !== 1) {
              setErrors(['분할할 PDF 한 개만 선택하세요.']);
              return;
            }
            start({
              action: 'read',
              sources: merge ? sources : [],
              files,
              firstId: nextId.current,
            });
            nextId.current += files.length;
          }}
        />
        {sources.length > 0 && (
          <fieldset className={form.fields} disabled={busy}>
            <legend className="sr-only">파일과 쪽 번호</legend>
            <p className={form.hint}>
              쪽 번호는 1부터 시작해요. 3-5,12처럼 적으면 3, 4, 5, 12쪽을 차례로 가져와요.
            </p>
            {sources.map((source, index) => {
              const issue = selections.get(source.id)!.error;
              return (
                <div key={source.id} className={styles.source}>
                  <div>
                    <strong>{source.file.name}</strong>
                    <p className={form.hint}>
                      {source.count}쪽 · {formatSize(source.file.size)}
                    </p>
                  </div>
                  <label className={form.field}>
                    가져올 쪽 <span className="sr-only">{source.file.name}</span>
                    <input
                      type="text"
                      value={source.range}
                      maxLength={3000}
                      aria-invalid={Boolean(issue)}
                      onChange={(event) =>
                        changeSources(
                          sources.map((item) =>
                            item === source ? { ...source, range: event.target.value } : item,
                          ),
                        )
                      }
                    />
                  </label>
                  {merge && (
                    <div className={utility.row}>
                      {!matching && (
                        <>
                          <button
                            type="button"
                            className={form.button}
                            disabled={index === 0}
                            aria-label={`${source.file.name} 위로`}
                            onClick={() => changeSources(moveItem(sources, index, index - 1))}
                          >
                            위로
                          </button>
                          <button
                            type="button"
                            className={form.button}
                            disabled={index === sources.length - 1}
                            aria-label={`${source.file.name} 아래로`}
                            onClick={() => changeSources(moveItem(sources, index, index + 1))}
                          >
                            아래로
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        className={form.button}
                        aria-label={`${source.file.name} 삭제`}
                        onClick={() => changeSources(sources.filter((item) => item !== source))}
                      >
                        삭제
                      </button>
                    </div>
                  )}
                  {issue && (
                    <p className={form.error} role="alert">
                      {issue}
                    </p>
                  )}
                </div>
              );
            })}
          </fieldset>
        )}
        {sources.length > 0 && (
          <fieldset className={form.fields} disabled={busy}>
            <legend className="sr-only">저장 방법</legend>
            {!merge && (
              <div className={utility.twoColumns}>
                <label className={form.field}>
                  분할 방식
                  <select
                    value={groups ? 'groups' : 'extract'}
                    onChange={(event) => {
                      invalidate();
                      setGroups(event.target.value === 'groups');
                    }}
                  >
                    <option value="extract">선택한 쪽을 PDF 하나로 추출</option>
                    <option value="groups">일정한 쪽 수로 나누기</option>
                  </select>
                </label>
                {groups && (
                  <label className={form.field}>
                    한 파일에 넣을 쪽 수
                    <input
                      type="number"
                      min={1}
                      max={maxPdfPages}
                      value={size}
                      onChange={(event) => {
                        invalidate();
                        setSize(event.target.value);
                      }}
                    />
                  </label>
                )}
              </div>
            )}
            {(merge || groups) && (
              <>
                <label className={utility.checkbox}>
                  <input
                    type="checkbox"
                    checked={byStudent}
                    onChange={(event) => {
                      if (merge) resetOrder();
                      else invalidate();
                      setByStudent(event.target.checked);
                    }}
                  />
                  {merge ? '명단 순으로 합치기' : '학번을 파일명으로 사용'}
                </label>
                {byStudent && (
                  <label className={form.field}>
                    학번 명단 (한 줄에 하나씩)
                    <textarea
                      rows={4}
                      maxLength={30000}
                      spellCheck={false}
                      value={roster}
                      onChange={(event) => {
                        if (merge) resetOrder();
                        else invalidate();
                        setRoster(event.target.value);
                      }}
                    />
                    <span className={form.hint}>
                      {merge
                        ? '파일명에서 첫 공백, 밑줄, 하이픈, 마침표 앞의 학번을 대조해요. 001_과제.pdf는 001과 일치해요.'
                        : '파일 수에 맞춰 학번을 적으세요. 일반 파일명으로 저장하려면 학번 사용을 해제하세요.'}
                    </span>
                  </label>
                )}
              </>
            )}
            {match && (
              <div className={styles.match} aria-live="polite">
                <strong>일치한 파일 {match.matched.length}개</strong>
                <p>누락 학번 · {match.missing.join(', ') || '없음'}</p>
                <p>중복 학번 · {match.duplicates.join(', ') || '없음'}</p>
                <p>명단 외 파일 · {match.extra.join(', ') || '없음'}</p>
                {requiresConfirmation && match.matched.length > 0 && (
                  <label className={utility.checkbox}>
                    <input
                      type="checkbox"
                      checked={confirmed}
                      onChange={(event) => {
                        invalidate();
                        setConfirmed(event.target.checked);
                      }}
                    />
                    누락·중복·명단 외 항목을 제외하고 일치한 파일만 합칠게요.
                  </label>
                )}
              </div>
            )}
          </fieldset>
        )}
      </section>

      {sources.length > 0 && !badRange && (
        <section className={form.panel} aria-label="저장 전 확인">
          <div className={form.panelHeading}>
            <h2>
              최종 순서 <span>{pages.length}쪽</span>
            </h2>
            {edited && (
              <button type="button" className={form.button} disabled={busy} onClick={resetOrder}>
                입력한 쪽으로 복원
              </button>
            )}
          </div>
          {edited && (
            <p className={form.hint}>
              파일, 쪽 범위{merge && ' 또는 명단 순서'}를 바꾸면 여기서 옮기거나 뺀 쪽을 초기화해요.
            </p>
          )}
          {page && preview && (
            <div className={utility.twoColumns}>
              <fieldset className={form.fields} disabled={busy}>
                <legend className="sr-only">쪽 순서 편집</legend>
                <label className={form.field}>
                  미리 볼 쪽
                  <select
                    size={Math.min(8, Math.max(2, pages.length))}
                    className={styles.order}
                    value={selected}
                    onChange={(event) => setSelected(Number(event.target.value))}
                  >
                    {pages.map((item, index) => (
                      <option key={`${item.source}-${item.number}`} value={index}>
                        {index + 1}. 원본 {item.number}쪽 ·{' '}
                        {sources.find((source) => source.id === item.source)?.file.name}
                      </option>
                    ))}
                  </select>
                </label>
                <div className={utility.row}>
                  <button
                    type="button"
                    className={form.button}
                    disabled={!allowMove(selected - 1)}
                    onClick={() => editPages(moveItem(pages, selected, selected - 1), selected - 1)}
                  >
                    앞으로
                  </button>
                  <button
                    type="button"
                    className={form.button}
                    disabled={!allowMove(selected + 1)}
                    onClick={() => editPages(moveItem(pages, selected, selected + 1), selected + 1)}
                  >
                    뒤로
                  </button>
                  <button
                    type="button"
                    className={form.button}
                    onClick={() =>
                      editPages(
                        pages.filter((item) => item !== page),
                        selected,
                      )
                    }
                  >
                    쪽 제외
                  </button>
                </div>
              </fieldset>
              <PdfPreview key={preview.id} file={preview.file} number={page.number} />
            </div>
          )}
          {groups && plans.length > 0 && (
            <>
              <h3>저장할 파일 {plans.length}개</h3>
              <div className={styles.tableWrap}>
                <table>
                  <thead>
                    <tr>
                      <th>원본 쪽</th>
                      <th>학번</th>
                      <th>파일명</th>
                      {outputs.length > 0 && <th>다운로드</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {plans.map((plan, index) => (
                      <tr key={plan.name}>
                        <td>{describePages(plan.pages)}</td>
                        <td>{plan.student ?? '—'}</td>
                        <td>{plan.name}</td>
                        {outputs[index] && (
                          <td>
                            <DownloadButton
                              name={plan.name}
                              blob={outputs[index].blob}
                              label={`${plan.name} 저장`}
                            >
                              저장
                            </DownloadButton>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
          {error && (
            <p role="alert" className={form.error}>
              {error}
            </p>
          )}
          {!error && !outputs.length && (
            <button
              type="button"
              className={form.primary}
              disabled={busy || (requiresConfirmation && !confirmed)}
              onClick={() => start({ action: 'export', sources: ordered, plans })}
            >
              {merge ? 'PDF 합치기' : groups ? 'PDF 분할' : '선택한 쪽 추출'}
            </button>
          )}
          {outputs.length > 0 && (
            <div className={form.panelHeading}>
              <p role="status" className={form.status}>
                PDF {outputs.length}개를 만들었어요.
              </p>
              {groups ? (
                <button className={form.primary} type="button" disabled={busy} onClick={saveZip}>
                  전체 ZIP 저장
                </button>
              ) : (
                <DownloadButton blob={outputs[0].blob} name={outputs[0].name}>
                  PDF 저장 · {formatSize(outputs[0].blob.size)}
                </DownloadButton>
              )}
            </div>
          )}
        </section>
      )}
      {busy && (
        <div className={form.panelHeading}>
          <p role="status" className={form.status}>
            {progress}
          </p>
          <button className={form.button} type="button" onClick={cancel}>
            작업 취소
          </button>
        </div>
      )}
      {errors.length > 0 && (
        <ul className={form.error} role="alert">
          {errors.map((message, index) => (
            <li key={index}>{message}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
