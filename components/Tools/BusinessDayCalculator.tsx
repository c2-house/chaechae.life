'use client';

import { useState, type FormEvent } from 'react';
import { Temporal } from '@js-temporal/polyfill';
import { CalendarDays } from 'lucide-react';
import { businessDays, type BusinessDay } from '@/lib/tools/business-days';
import { addDays } from '@/lib/tools/calendar';
import form from './ToolForms.module.css';
import styles from './UtilityTools.module.css';
import calendar from './BusinessDayCalculator.module.css';

function MonthCalendar({ days, marked }: { days: BusinessDay[]; marked: string[] }) {
  const [selected, setSelected] = useState(marked[0].slice(0, 7));
  const months = [...new Set(days.map(({ date }) => date.slice(0, 7)))];
  const first = Temporal.PlainDate.from(selected + '-01');
  const byDate = new Map(days.map((day) => [day.date, day]));
  const closed = days.filter((day) => day.reasons.length);
  return (
    <>
      <label className={form.field}>
        결과 달력
        <select value={selected} onChange={(event) => setSelected(event.target.value)}>
          {months.map((month) => (
            <option key={month} value={month}>
              {month.slice(0, 4)}년 {Number(month.slice(5))}월
            </option>
          ))}
        </select>
      </label>
      <ol className={calendar.month}>
        {Array.from('월화수목금토일', (label) => (
          <li key={label}>{label}</li>
        ))}
        {Array.from({ length: first.daysInMonth }, (_, index) => {
          const date = addDays(first.toString(), index);
          const day = byDate.get(date);
          const label = day?.reasons.join(' · ');
          const highlight = marked.includes(date);
          return (
            <li
              key={date}
              className={calendar.day}
              style={index === 0 ? { gridColumnStart: first.dayOfWeek } : undefined}
              data-marked={highlight}
              data-counted={day?.counted}
              data-closed={!!label}
              aria-label={[date, label, highlight && '결과', day?.counted && '영업일']
                .filter(Boolean)
                .join(' ')}
            >
              <time dateTime={date}>{index + 1}</time>
              {highlight && <strong>결과</strong>}
              {label && <span>{label}</span>}
            </li>
          );
        })}
      </ol>
      <details className={calendar.sources}>
        <summary>기간 중 쉬는 날 {closed.length}일</summary>
        <ul>
          {closed.map(({ date, reasons }) => (
            <li key={date}>
              {date} · {reasons.join(' · ')}
            </li>
          ))}
        </ul>
      </details>
    </>
  );
}

export default function BusinessDayCalculator() {
  const [start, setStart] = useState('');
  const [mode, setMode] = useState('range');
  const [closed, setClosed] = useState(['']);
  const [result, setResult] = useState<{
    days: BusinessDay[];
    marked: string[];
    summary: string;
    estimated: boolean;
  }>();
  const [error, setError] = useState('');

  function clear() {
    setResult(undefined);
    setError('');
  }

  function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const options = {
      start,
      includeStart: fields.has('includeStart'),
      closed: closed.filter(Boolean),
    };
    try {
      const computed = businessDays(
        mode === 'interval'
          ? { ...options, mode, end: String(fields.get('end')) }
          : mode === 'shift'
            ? { ...options, mode, offset: Number(fields.get('offset')) }
            : {
                ...options,
                mode: 'range',
                min: Number(fields.get('min')),
                max: Number(fields.get('max')),
              },
      );
      const marked = [...new Set([computed.earliest, computed.last])];
      setResult({
        days: computed.days,
        estimated: computed.estimated,
        marked,
        summary: mode === 'interval' ? `${computed.count}영업일` : marked.join(' ~ '),
      });
      setError('');
    } catch (error) {
      setResult(undefined);
      setError(error instanceof RangeError ? error.message : '날짜와 영업일 수를 확인해 주세요.');
    }
  }

  return (
    <div className={form.tool}>
      <form
        className={form.panel}
        onSubmit={calculate}
        onChange={clear}
        onReset={() => {
          clear();
          setStart('');
          setMode('range');
          setClosed(['']);
        }}
      >
        <div className={form.panelHeading}>
          <h2>기준 날짜와 계산 방식</h2>
          <button
            type="button"
            className={form.button}
            onClick={() => {
              setStart(Temporal.Now.plainDateISO('Asia/Seoul').toString());
              clear();
            }}
          >
            오늘로 설정
          </button>
        </div>
        <div className={styles.twoColumns}>
          <label className={form.field}>
            기준일
            <input
              type="date"
              required
              value={start}
              onChange={(event) => setStart(event.target.value)}
            />
          </label>
          <label className={form.field}>
            계산 방식
            <select value={mode} onChange={(event) => setMode(event.target.value)}>
              <option value="range">예상 기간</option>
              <option value="shift">영업일 전후</option>
              <option value="interval">두 날짜 사이 영업일 수</option>
            </select>
          </label>
        </div>
        {mode === 'range' && (
          <div className={styles.twoColumns}>
            <label className={form.field}>
              최소 영업일
              <input type="number" name="min" min={0} required defaultValue={3} />
            </label>
            <label className={form.field}>
              최대 영업일
              <input type="number" name="max" min={0} required defaultValue={5} />
            </label>
          </div>
        )}
        {mode === 'shift' && (
          <label className={form.field}>
            더할 영업일 수 (이전은 음수)
            <input type="number" name="offset" required defaultValue={1} />
          </label>
        )}
        {mode === 'interval' && (
          <label className={form.field}>
            종료일
            <input type="date" name="end" required />
          </label>
        )}
        <label className={styles.checkbox}>
          <input type="checkbox" name="includeStart" />
          기준일 포함
        </label>
        {closed.map((day, index) => (
          <div className={styles.row} key={index}>
            <label className={form.field}>
              추가 휴무일 {index + 1} (선택)
              <input
                type="date"
                value={day}
                onChange={(event) => {
                  setClosed(closed.map((date, i) => (i === index ? event.target.value : date)));
                }}
              />
            </label>
            {closed.length > 1 && (
              <button
                type="button"
                className={form.button}
                aria-label={`추가 휴무일 ${index + 1} 삭제`}
                onClick={() => {
                  setClosed(closed.filter((_, i) => i !== index));
                  clear();
                }}
              >
                삭제
              </button>
            )}
          </div>
        ))}
        <p className={form.hint}>
          주말과 한국 공휴일을 제외해요. 종료일이 영업일이면 그날까지 세요.
        </p>
        <div className={styles.row}>
          <button type="submit" className={form.primary}>
            <CalendarDays size={18} aria-hidden="true" /> 영업일 계산
          </button>
          <button className={form.button} type="button" onClick={() => setClosed([...closed, ''])}>
            휴무일 추가
          </button>
          <button className={form.button} type="reset">
            초기화
          </button>
        </div>
        {error && (
          <p role="alert" className={form.error}>
            {error}
          </p>
        )}
      </form>
      {result && (
        <section className={form.panel} aria-label="영업일 계산 결과">
          <p className={styles.sum} role="status">
            {result.estimated && '예상 '}
            {result.summary}
          </p>
          {result.estimated && (
            <p className={form.hint}>
              현행 규칙으로 공휴일을 추정한 기간이 포함돼요. 임시공휴일이나 변경된 일정은 확인 후
              휴무일에 추가하세요.
            </p>
          )}
          {mode === 'interval' && <p>{result.marked.join(' ~ ')}</p>}
          <MonthCalendar days={result.days} marked={result.marked} />
        </section>
      )}
      <details className={calendar.sources}>
        <summary>한국 공휴일 기준과 출처</summary>
        <p>
          <a href="https://astro.kasi.re.kr/kor/life/post/almanac">한국천문연구원 월력요항</a>과{' '}
          <a href="https://www.data.go.kr/data/15012690/openapi.do">특일 정보</a>에서 공휴일을
          확인할 수 있어요.
        </p>
        <p>
          공식 달력을 아직 반영하지 않은 기간은 한국 음력과{' '}
          <a href="https://www.law.go.kr/법령/관공서의공휴일에관한규정">공휴일 규정</a>에 따라
          설·추석 연휴와 대체공휴일 등을 계산해요. 이때는 결과에 ‘예상’이 표시돼요.
        </p>
      </details>
    </div>
  );
}
