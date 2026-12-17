'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Users } from 'lucide-react';
import { assignLateNames, makeGroups, parseNames, type GroupMode } from '@/lib/tools/random';
import { prepareSeats } from '@/lib/tools/seat-transfer';
import CopyResultButton from './CopyResultButton';
import form from './ToolForms.module.css';
import styles from './UtilityTools.module.css';

export default function RandomGroups() {
  const router = useRouter();
  const [roster, setRoster] = useState('');
  const [mode, setMode] = useState<GroupMode>('count');
  const [result, setResult] = useState<{ groups: string[][]; capacity: number }>();
  const [error, setError] = useState('');
  const [lateError, setLateError] = useState('');
  const [status, setStatus] = useState('');

  function make(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const names = parseNames(roster);
    const amount = Number(fields.get('amount'));

    if (!names.length || (mode === 'count' && amount > names.length)) {
      setError(
        names.length
          ? `명단에 ${names.length}명이 있어요. 조 수는 ${names.length} 이하로 입력해 주세요.`
          : '편성할 사람의 이름을 입력해 주세요.',
      );
      return;
    }
    if (!Number.isSafeInteger(amount) || amount < 1) {
      setError('1 이상의 정수를 입력해 주세요.');
      return;
    }

    const groups = makeGroups(names, mode, amount);
    setResult({ groups, capacity: mode === 'capacity' ? amount : Infinity });
    setError('');
    setLateError('');
    setStatus(`${names.length}명을 ${groups.length}개 조로 편성했어요.`);
  }

  function addLate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!result) return;

    const element = event.currentTarget;
    const existing = new Set(result.groups.flat());
    const entered = parseNames(String(new FormData(element).get('late')));
    const late = entered.filter((name) => !existing.has(name));
    if (!late.length) {
      setLateError(
        entered.length
          ? '입력한 사람은 이미 조에 배정돼 있어요.'
          : '추가로 배정할 사람을 입력해 주세요.',
      );
      return;
    }

    const groups = assignLateNames(result.groups, late, result.capacity);
    setResult({ ...result, groups });
    setRoster((previous) => [...new Set([...parseNames(previous), ...late])].join('\n'));
    setLateError('');
    setStatus(
      `${late.length}명을 추가 배정했어요.${
        entered.length > late.length
          ? ` 기존 배정 ${entered.length - late.length}명은 건너뛰었어요.`
          : ''
      }`,
    );
    element.reset();
  }

  const copyText = result?.groups
    .map((group, index) => `${index + 1}조\n${group.join('\n')}`)
    .join('\n\n');

  return (
    <div className={form.tool}>
      <form className={form.panel} onSubmit={make}>
        <label className={form.field}>
          편성 명단
          <textarea
            rows={6}
            value={roster}
            aria-describedby="groups-roster-help"
            onChange={(event) => {
              setRoster(event.target.value);
              setError('');
            }}
          />
        </label>
        <p id="groups-roster-help" className={form.hint}>
          이름을 쉼표나 줄바꿈으로 구분하세요. 동명이인은 이름 뒤에 번호를 붙여 주세요.
        </p>
        <div className={styles.twoColumns}>
          <label className={form.field}>
            편성 기준
            <select
              value={mode}
              onChange={(event) => {
                setMode(event.target.value === 'capacity' ? 'capacity' : 'count');
                setError('');
              }}
            >
              <option value="count">조 수</option>
              <option value="capacity">조당 최대 인원</option>
            </select>
          </label>
          <label className={form.field}>
            {mode === 'count' ? '조 수' : '조당 최대 인원'}
            <input key={mode} name="amount" type="number" min={1} defaultValue={2} required />
          </label>
        </div>
        {error && (
          <p className={form.error} role="alert">
            {error}
          </p>
        )}
        <button type="submit" className={form.primary}>
          <Users size={18} aria-hidden="true" /> 조 편성
        </button>
      </form>

      <p className="sr-only" role="status">
        {status}
      </p>
      {result && (
        <section className={form.panel} aria-labelledby="group-results">
          <div className={form.panelHeading}>
            <h2 id="group-results">
              편성 결과 <span>{result.groups.length}개 조</span>
            </h2>
            <div className={styles.row}>
              <CopyResultButton text={copyText ?? ''} />
              <button
                className={form.button}
                type="button"
                onClick={() => {
                  prepareSeats(result.groups);
                  router.push('/tools/random-seats');
                }}
              >
                이 조로 자리 배치
              </button>
            </div>
          </div>
          <ul className={styles.groups}>
            {result.groups.map((group, index) => (
              <li className={styles.group} key={index}>
                <h3>{index + 1}조</h3>
                <ul>
                  {group.map((name) => (
                    <li key={name}>{name}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
          <form className={styles.nestedForm} onSubmit={addLate}>
            <label className={form.field}>
              늦게 온 사람
              <textarea
                name="late"
                rows={2}
                aria-describedby="groups-late-help"
                onChange={() => setLateError('')}
              />
            </label>
            <p className={form.hint} id="groups-late-help">
              이름을 쉼표나 줄바꿈으로 구분하세요. 기존 배정은 유지하고 인원이 적은 조부터 채워요.
            </p>
            {lateError && (
              <p className={form.error} role="alert">
                {lateError}
              </p>
            )}
            <button className={form.button} type="submit">
              기존 조에 추가 배정
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
