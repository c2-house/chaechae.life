'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Temporal } from '@js-temporal/polyfill';
import { addDays, dateInterval } from '@/lib/tools/calendar';
import form from './ToolForms.module.css';
import styles from './UtilityTools.module.css';

export default function DateCalculator() {
  const [base, setBase] = useState('');
  const [offset, setOffset] = useState('1');
  const [end, setEnd] = useState('');
  const [includeStart, setIncludeStart] = useState(false);
  const bounds = { min: '0001-01-01', max: '9999-12-31' };
  let added = '';
  let interval;
  let error = '';

  if (base && offset) {
    try {
      added = addDays(base, Number(offset));
    } catch {
      error = '결과가 1년부터 9999년 사이가 되도록 날짜와 정수 일수를 입력해 주세요.';
    }
  }
  if (base && end) {
    try {
      interval = dateInterval(base, end, includeStart);
    } catch {
      // A native date field can temporarily contain a year beyond its maximum.
    }
  }

  return (
    <div className={form.tool}>
      <section className={form.panel}>
        <div className={form.panelHeading}>
          <h2>기준 날짜</h2>
          <button
            type="button"
            className={form.button}
            onClick={() => setBase(Temporal.Now.plainDateISO().toString())}
          >
            오늘로 설정
          </button>
        </div>
        <label className={form.field}>
          기준일
          <input type="date" {...bounds} value={base} onChange={(e) => setBase(e.target.value)} />
        </label>
      </section>
      <section className={form.panel}>
        <h2>날짜 더하기</h2>
        <label className={form.field}>
          더할 일수
          <input
            type="number"
            step="1"
            value={offset}
            onChange={(e) => setOffset(e.target.value)}
          />
        </label>
        <p className={form.hint}>기준일은 0일이에요. 이전 날짜는 음수로 계산해요.</p>
        <div role="status">
          {added && <p className={styles.sum}>{added}</p>}
          {error && <p className={form.error}>{error}</p>}
        </div>
      </section>
      <section className={form.panel}>
        <h2>디데이와 평일 수</h2>
        <label className={form.field}>
          목표일
          <input type="date" {...bounds} value={end} onChange={(e) => setEnd(e.target.value)} />
        </label>
        <label className={styles.checkbox}>
          <input
            type="checkbox"
            checked={includeStart}
            onChange={(e) => setIncludeStart(e.target.checked)}
          />
          기간에 기준일 포함
        </label>
        <p className={form.hint}>
          목표일까지 월~금만 평일로 세며, 공휴일은 별도로 빼지 않아요. 디데이는 두 날짜의 차이예요.
        </p>
        <Link className={form.button} href="/tools/business-day-calculator">
          공휴일을 빼고 계산하기
        </Link>
        <div role="status">
          {interval ? (
            <>
              <p className={styles.sum}>
                {interval.difference === 0
                  ? 'D-DAY'
                  : `D${interval.difference > 0 ? '-' : '+'}${Math.abs(interval.difference)}`}
              </p>
              <p>
                기간 {interval.days}일 · 평일 {interval.weekdays}일 (기준일{' '}
                {includeStart ? '포함' : '제외'})
              </p>
            </>
          ) : (
            base && end && <p className={form.error}>1년부터 9999년 사이의 날짜를 입력해 주세요.</p>
          )}
        </div>
      </section>
    </div>
  );
}
