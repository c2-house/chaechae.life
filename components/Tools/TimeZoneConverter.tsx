'use client';

import { useState, type FormEvent } from 'react';
import { Globe, X } from 'lucide-react';
import {
  cities,
  cityOptions,
  cityTime,
  currentCityTime,
  describeTimeDifference,
  resolveLocalTime,
  type City,
} from '@/lib/tools/time-zones';
import CopyResultButton from './CopyResultButton';
import form from './ToolForms.module.css';
import styles from './UtilityTools.module.css';

export default function TimeZoneConverter() {
  const [basis, setBasis] = useState<City>('Asia/Seoul');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [targets, setTargets] = useState<City[]>([
    'America/New_York',
    'Europe/London',
    'America/Los_Angeles',
  ]);
  const [candidate, setCandidate] = useState<City | ''>('');
  const [resolution, setResolution] = useState<ReturnType<typeof resolveLocalTime>>();
  const [occurrence, setOccurrence] = useState<'earlier' | 'later'>();
  const [error, setError] = useState('');

  function clearResult() {
    setResolution(undefined);
    setOccurrence(undefined);
    setError('');
  }

  function convert(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    clearResult();
    if (!targets.length) {
      setError('시간을 확인할 도시를 한 곳 이상 추가해 주세요.');
      return;
    }

    try {
      const next = resolveLocalTime(date, time, basis);
      if (next.type === 'skipped') {
        setError('서머타임 전환으로 이 도시에는 해당 시각이 없어요. 다른 시각을 선택해 주세요.');
        return;
      }
      setResolution(next);
    } catch {
      setError('입력한 날짜와 시각을 확인해 주세요.');
    }
  }

  const origin =
    resolution?.type === 'unique'
      ? resolution.value
      : resolution?.type === 'repeated' && occurrence
        ? resolution[occurrence]
        : undefined;
  const rows =
    origin && targets.length
      ? [basis, ...targets].map((city) => {
          const row = cityTime(origin, city);
          const comparison = [
            row.dateChange,
            city !== basis && describeTimeDifference(row.offsetDifferenceSeconds, basis),
          ]
            .filter(Boolean)
            .join(' · ');
          return { ...row, comparison };
        })
      : [];
  const comparisonText = [
    `도시별 현지 시간 (${cities[basis]} 기준)`,
    ...rows.map((row) =>
      [cities[row.city], `${row.date} ${row.time} (${row.offset})`, row.comparison]
        .filter(Boolean)
        .join(' · '),
    ),
  ].join('\n');

  return (
    <div className={form.tool}>
      <form className={form.panel} onSubmit={convert}>
        <div className={styles.threeColumns}>
          <label className={form.field}>
            기준 도시
            <select
              value={basis}
              onChange={(event) => {
                const city = event.target.value as City;
                setBasis(city);
                setTargets((current) => current.filter((target) => target !== city));
                setCandidate('');
                clearResult();
              }}
            >
              {cityOptions.map(([city, name]) => (
                <option key={city} value={city}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label className={form.field}>
            기준 날짜
            <input
              type="date"
              value={date}
              onChange={(event) => {
                setDate(event.target.value);
                clearResult();
              }}
              required
            />
          </label>
          <label className={form.field}>
            기준 시각
            <input
              type="time"
              value={time}
              onChange={(event) => {
                setTime(event.target.value);
                clearResult();
              }}
              required
            />
          </label>
        </div>
        <button
          className={form.button}
          type="button"
          onClick={() => {
            const now = currentCityTime(basis);
            setDate(now.date);
            setTime(now.time);
            clearResult();
          }}
        >
          현재 시각 입력
        </button>

        <fieldset className={form.fields}>
          <legend>비교할 도시</legend>
          {targets.length > 0 && (
            <ul className={styles.cities}>
              {targets.map((city) => (
                <li key={city}>
                  <button
                    className={form.button}
                    type="button"
                    aria-label={`${cities[city]} 제외`}
                    onClick={() =>
                      setTargets((current) => current.filter((target) => target !== city))
                    }
                  >
                    {cities[city]} <X size={15} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className={styles.row}>
            <label className={form.field}>
              추가할 도시
              <select
                value={candidate}
                onChange={(event) => setCandidate(event.target.value as City | '')}
              >
                <option value="">도시 선택</option>
                {cityOptions
                  .filter(([city]) => city !== basis && !targets.includes(city))
                  .map(([city, name]) => (
                    <option key={city} value={city}>
                      {name}
                    </option>
                  ))}
              </select>
            </label>
            <button
              className={form.button}
              type="button"
              disabled={!candidate}
              onClick={() => {
                if (!candidate) return;
                setTargets((current) => [...current, candidate]);
                setCandidate('');
                setError('');
              }}
            >
              도시 추가
            </button>
          </div>
        </fieldset>
        {error && (
          <p className={form.error} role="alert">
            {error}
          </p>
        )}
        <button className={form.primary} type="submit">
          <Globe size={18} aria-hidden="true" /> 시간 변환
        </button>
      </form>

      <p role="status" className="sr-only">
        {rows.length > 0
          ? `${rows.length}개 도시의 시각을 계산했어요.`
          : resolution?.type === 'repeated' &&
            '같은 시각이 두 번 나타나요. 기준 시각을 선택해 주세요.'}
      </p>
      {resolution?.type === 'repeated' && (
        <section className={form.panel} aria-labelledby="choose-time">
          <h2 id="choose-time">두 번 나타나는 시각이에요</h2>
          <p className={form.hint}>
            서머타임 전환으로 기준 도시의 시각이 겹쳐요. UTC 오프셋을 확인하고 변환할 시각을
            선택하세요.
          </p>
          <label className={form.field}>
            기준 시각 구분
            <select
              value={occurrence ?? ''}
              onChange={(event) =>
                setOccurrence((event.target.value || undefined) as typeof occurrence)
              }
            >
              <option value="">시각 선택</option>
              <option value="earlier">
                첫 번째 {time} (UTC{resolution.earlier.offset})
              </option>
              <option value="later">
                두 번째 {time} (UTC{resolution.later.offset})
              </option>
            </select>
          </label>
        </section>
      )}

      {rows.length > 0 && (
        <section className={form.panel} aria-labelledby="city-results">
          <div className={form.panelHeading}>
            <h2 id="city-results">도시별 현지 시간</h2>
            <CopyResultButton label="시간 비교 결과 복사" text={comparisonText} />
          </div>
          <ul className={styles.timeList}>
            {rows.map((row) => (
              <li key={row.city}>
                <strong>
                  {cities[row.city]}
                  {row.city === basis && ' (기준)'}
                </strong>
                <span className={styles.details}>
                  {row.date} · {row.offset}
                  {row.comparison && ` · ${row.comparison}`}
                </span>
                <time dateTime={row.time}>{row.time}</time>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
