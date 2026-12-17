'use client';

import { useState, useRef } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import { compareTexts, type ChangeRow } from '@/lib/tools/text-diff';
import CopyResultButton from './CopyResultButton';
import form from './ToolForms.module.css';
import util from './UtilityTools.module.css';
import styles from './Documents.module.css';

function summary(row: ChangeRow) {
  const from = row.before ? '원문 ' + row.before.line + '행 ' + row.before.text : '';
  const to = row.after ? '수정본 ' + row.after.line + '행 ' + row.after.text : '';
  return [row.label, from, to].filter(Boolean).join(' · ');
}

export default function TextDiff() {
  const [original, setOriginal] = useState('');
  const [revised, setRevised] = useState('');
  const [ignoreSpaces, setSpaces] = useState(false);
  const [ignoreBreaks, setBreaks] = useState(false);
  const [results, setResults] = useState<ChangeRow[]>();
  const [error, setError] = useState('');
  const [current, setCurrent] = useState(0);
  const before = useRef<HTMLTextAreaElement>(null);
  const after = useRef<HTMLTextAreaElement>(null);
  const rowRefs = useRef<(HTMLLIElement | null)[]>([]);
  function clear() {
    setResults(undefined);
    setError('');
    setCurrent(0);
  }
  function compare() {
    clear();
    if (!original && !revised) {
      setError('원문이나 수정본을 입력하세요.');
      return;
    }
    if ([original, revised].some((text) => text.length > 30000 || text.split('\n').length > 1500)) {
      setError('각 글을 3만 자, 1,500행 이내로 나눠 주세요.');
      return;
    }
    try {
      setResults(compareTexts(original, revised, { ignoreSpaces, ignoreBreaks }));
    } catch (error) {
      setError((error as Error).message);
    }
  }
  function jump(index: number, detail?: ChangeRow['details'][number]) {
    const row = results?.[index];
    if (!row) return;
    setCurrent(index);
    function select(field: HTMLTextAreaElement | null, part?: { start: number; text: string }) {
      if (field && part) field.setSelectionRange(part.start, part.start + part.text.length);
    }
    select(before.current, detail?.from ?? row.before);
    select(after.current, detail?.to ?? row.after);
    const element = rowRefs.current[index];
    element?.focus({ preventScroll: true });
    const part = detail?.from ?? detail?.to;
    const line = detail?.from ? row.before : row.after;
    const paragraph = element?.querySelector(
      detail?.from ? '[data-original] p' : '[data-revised] p',
    );
    if (part && line && paragraph) {
      const walker = document.createTreeWalker(paragraph, NodeFilter.SHOW_TEXT);
      let remaining = part.start - line.start;
      let node = walker.nextNode();
      while (node) {
        const size = node.textContent?.length ?? 0;
        if (remaining < size) {
          const range = document.createRange();
          range.setStart(node, remaining);
          range.setEnd(node, remaining + 1);
          window.scrollBy({ top: range.getBoundingClientRect().top - window.innerHeight / 2 });
          return;
        }
        remaining -= size;
        node = walker.nextNode();
      }
    }
    element?.scrollIntoView({ block: 'center' });
  }
  const details =
    results?.flatMap((row, index) => row.details.map((item) => ({ item, index }))) ?? [];
  return (
    <div className={form.tool}>
      <section className={form.panel} aria-label="비교할 글">
        <div className={util.twoColumns}>
          <label className={form.field}>
            원문
            <textarea
              ref={before}
              rows={9}
              value={original}
              placeholder="변경 전 글을 붙여 넣으세요."
              onChange={(e) => {
                clear();
                setOriginal(e.target.value);
              }}
            />
          </label>
          <label className={form.field}>
            수정본
            <textarea
              ref={after}
              rows={9}
              value={revised}
              placeholder="변경 후 글을 붙여 넣으세요."
              onChange={(e) => {
                clear();
                setRevised(e.target.value);
              }}
            />
          </label>
        </div>
        <div className={util.row}>
          <label className={util.checkbox}>
            <input
              type="checkbox"
              checked={ignoreSpaces}
              onChange={(e) => {
                clear();
                setSpaces(e.target.checked);
              }}
            />
            띄어쓰기 무시
          </label>
          <label className={util.checkbox}>
            <input
              type="checkbox"
              checked={ignoreBreaks}
              onChange={(e) => {
                clear();
                setBreaks(e.target.checked);
              }}
            />
            줄바꿈 무시
          </label>
        </div>
        <div className={util.row}>
          <button className={form.primary} onClick={compare}>
            비교하기
          </button>
          <button
            className={form.button}
            onClick={() => {
              clear();
              setOriginal(revised);
              setRevised(original);
            }}
          >
            <ArrowLeftRight size={17} aria-hidden="true" />
            맞바꾸기
          </button>
          <button
            className={form.button}
            onClick={() => {
              clear();
              setOriginal('');
              setRevised('');
              setBreaks(false);
              setSpaces(false);
            }}
          >
            초기화
          </button>
        </div>
        <p className={form.hint}>
          각 글은 3만 자, 1,500행까지 비교해요. 한쪽만 입력하면 전체 추가 또는 삭제로 표시해요.
        </p>
        {error && (
          <p role="alert" className={form.error}>
            {error}
          </p>
        )}
      </section>
      {results && (
        <section className={form.panel} aria-label="비교 결과">
          <div className={form.panelHeading}>
            <h2 role="status">
              {results.length ? '변경 ' + results.length + '곳' : '두 글에 차이가 없어요.'}
            </h2>
            {results.length > 0 && (
              <CopyResultButton label="변경 요약 복사" text={results.map(summary).join('\n')} />
            )}
          </div>
          {details.length > 0 && (
            <div className={form.fields}>
              <h3>날짜·숫자·링크 변경 {details.length}곳</h3>
              <div className={util.row + ' ' + styles.important}>
                {details.map(({ item, index }, i) => (
                  <button key={i} className={form.button} onClick={() => jump(index, item)}>
                    {item.kind} {item.from && item.to ? '수정' : item.from ? '삭제' : '추가'} ·{' '}
                    {[item.from?.text, item.to?.text].filter(Boolean).join(' → ')}
                  </button>
                ))}
              </div>
            </div>
          )}
          {results.length > 0 && (
            <>
              <div className={form.panelHeading}>
                <button
                  className={form.button}
                  disabled={current === 0}
                  onClick={() => jump(current - 1)}
                >
                  이전 변경
                </button>
                <span role="status">
                  {current + 1} / {results.length}
                </span>
                <button
                  className={form.button}
                  disabled={current === results.length - 1}
                  onClick={() => jump(current + 1)}
                >
                  다음 변경
                </button>
              </div>
              <ol className={form.fields}>
                {results.map((row, index) => (
                  <li
                    className={styles.change}
                    key={index}
                    tabIndex={-1}
                    aria-current={current === index}
                    ref={(el) => {
                      rowRefs.current[index] = el;
                    }}
                  >
                    <strong>
                      {index + 1}. {row.label}
                    </strong>
                    <div className={util.twoColumns}>
                      {(['left', 'right'] as const).map((side) => {
                        const line = side === 'left' ? row.before : row.after;
                        return (
                          <div
                            key={side}
                            data-original={side === 'left' ? true : undefined}
                            data-revised={side === 'right' ? true : undefined}
                            className={side === 'left' ? styles.before : styles.after}
                          >
                            {line && (
                              <>
                                <span className={form.hint}>
                                  {side === 'left' ? '원문' : '수정본'}{' '}
                                  {ignoreBreaks ? '' : line.line + '행'}
                                </span>
                                <p>
                                  {row[side].map((part, i) =>
                                    part.changed ? <mark key={i}>{part.text}</mark> : part.text,
                                  )}
                                </p>
                              </>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </li>
                ))}
              </ol>
            </>
          )}
        </section>
      )}
    </div>
  );
}
