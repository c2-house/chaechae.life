'use client';

import { useState, type FormEvent } from 'react';
import { TimerReset } from 'lucide-react';
import { formatDuration, sumDurations } from '@/lib/tools/durations';
import CopyResultButton from './CopyResultButton';
import form from './ToolForms.module.css';
import styles from './UtilityTools.module.css';

export default function TimeSum() {
  const [result, setResult] = useState<ReturnType<typeof sumDurations>>();

  function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setResult(sumDurations(String(new FormData(event.currentTarget).get('durations'))));
  }

  const invalid = Boolean(result && (!result.count || result.invalid.length));
  const decimal =
    result && (result.total / 3600).toLocaleString('ko-KR', { maximumFractionDigits: 4 });

  return (
    <div className={form.tool}>
      <form className={form.panel} onSubmit={calculate}>
        <label className={form.field}>
          더할 시간
          <textarea
            name="durations"
            rows={7}
            placeholder={'1:30\n45분\n1.5시간'}
            aria-describedby={invalid ? 'duration-help duration-errors' : 'duration-help'}
            aria-invalid={invalid || undefined}
            onChange={() => setResult(undefined)}
          />
        </label>
        <p className={form.hint} id="duration-help">
          한 줄에 하나씩 입력하세요. 1:30은 1시간 30분이에요. 0:05:30처럼 초를 넣거나 45분,
          1.5시간처럼 써도 돼요.
        </p>
        {invalid && result && (
          <div className={form.error} id="duration-errors" role="alert">
            <p>
              {result.count
                ? '다음 줄의 형식이나 숫자를 확인해 주세요.'
                : '더할 시간을 한 줄 이상 입력해 주세요.'}
            </p>
            {result.invalid.length > 0 && (
              <ul>
                {result.invalid.map(({ line, value }) => (
                  <li key={line}>
                    {line}번째 줄 · {value}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        <button type="submit" className={form.primary}>
          <TimerReset size={18} aria-hidden="true" /> 시간 합산
        </button>
      </form>

      <p role="status" className="sr-only">
        {result && !invalid && `합계 ${formatDuration(result.total)}, 소수 시간 ${decimal}시간`}
      </p>
      {result && !invalid && (
        <section className={form.panel} aria-labelledby="duration-result">
          <div className={form.panelHeading}>
            <h2 id="duration-result">
              합계 <span>{result.count}개 항목</span>
            </h2>
            <CopyResultButton text={`${formatDuration(result.total)} (${decimal}시간)`} />
          </div>
          <div>
            <p className={styles.sum}>{formatDuration(result.total)}</p>
            <p className={form.hint}>소수 시간 · {decimal}시간</p>
          </div>
        </section>
      )}
    </div>
  );
}
