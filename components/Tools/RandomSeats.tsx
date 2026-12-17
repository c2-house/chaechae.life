'use client';

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from 'react';
import Link from 'next/link';
import { Printer, Shuffle } from 'lucide-react';
import { shuffled } from '@/lib/tools/random';
import { clearPendingGroups, pendingGroups } from '@/lib/tools/seat-transfer';
import {
  addStudent,
  changeSeats,
  drawSeats,
  initialPlan,
  layoutDesks,
  maxSide,
  parseRoster,
  type SeatingPlan,
  type SeatingResult,
} from '@/lib/tools/seating';
import form from './ToolForms.module.css';
import styles from './UtilityTools.module.css';
import css from './RandomSeats.module.css';

function Desks({
  plan,
  result,
  selected,
  onSeat,
}: {
  plan: SeatingPlan;
  result?: SeatingResult;
  selected?: number[];
  onSeat: (index: number) => void;
}) {
  return (
    <div className={`${css.board} ${result ? css.print : ''}`}>
      <h3>칠판</h3>
      <div className={css.scroll}>
        <div
          className={css.grid}
          style={
            {
              '--seat-columns': plan.columns,
              gridTemplateColumns: `repeat(${plan.columns}, minmax(70px, 1fr))`,
            } as CSSProperties
          }
        >
          {plan.desks.map((desk, i) => {
            const row = Math.floor(i / plan.columns) + 1;
            const column = (i % plan.columns) + 1;
            const label = desk.blocked
              ? '사용 불가'
              : result?.seats[i] ?? desk.fixed ?? (result ? '빈자리' : '사용 가능');
            const pinned = desk.fixed ? '고정' : result?.locked.includes(i) ? '잠금' : '';
            const zone = desk.zone ? `${desk.zone}조` : '';
            return (
              <button
                key={i}
                type="button"
                className={css.desk}
                onClick={() => onSeat(i)}
                aria-label={[`${row}행 ${column}열`, label, zone, pinned].filter(Boolean).join(' ')}
                aria-pressed={selected?.includes(i)}
                data-fixed={!!pinned}
                data-blocked={!!desk.blocked}
              >
                <small>
                  {row}-{column} {zone}
                </small>
                {label}
                {pinned && <small>{pinned}</small>}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function StudentConditions({
  plan,
  names,
  update,
}: {
  plan: SeatingPlan;
  names: string[];
  update: (plan: SeatingPlan) => void;
}) {
  const [first, setFirst] = useState('');
  const [second, setSecond] = useState('');
  const valid = names.includes(first);
  const canSeparate =
    valid &&
    names.includes(second) &&
    first !== second &&
    !plan.separate.some((pair) => pair.includes(first) && pair.includes(second));
  const options = names.map((name) => (
    <option key={name} value={name}>
      {name}
    </option>
  ));
  return (
    <details className={css.options}>
      <summary>
        학생별 조건 · 앞줄 {plan.front.length}명 · 좌우 인접 금지 {plan.separate.length}쌍
      </summary>
      <div className={styles.row}>
        <label className={form.field}>
          학생
          <select value={valid ? first : ''} onChange={(event) => setFirst(event.target.value)}>
            <option value="">이름 선택</option>
            {options}
          </select>
        </label>
        <button
          type="button"
          className={form.button}
          disabled={!valid || plan.front.includes(first)}
          onClick={() => update({ ...plan, front: [...plan.front, first] })}
        >
          앞줄 지정
        </button>
        <label className={form.field}>
          옆자리를 피할 학생
          <select
            value={names.includes(second) ? second : ''}
            onChange={(event) => setSecond(event.target.value)}
          >
            <option value="">이름 선택</option>
            {options}
          </select>
        </label>
        <button
          type="button"
          className={form.button}
          disabled={!canSeparate}
          onClick={() => update({ ...plan, separate: [...plan.separate, [first, second]] })}
        >
          좌우 인접 금지
        </button>
      </div>
      <ul className={styles.cities}>
        {plan.front.map((name) => (
          <li key={name}>
            <button
              type="button"
              className={form.button}
              onClick={() => update({ ...plan, front: plan.front.filter((item) => item !== name) })}
            >
              {name} 앞줄 해제
            </button>
          </li>
        ))}
        {plan.separate.map(([a, b], index) => (
          <li key={index}>
            <button
              type="button"
              className={form.button}
              onClick={() =>
                update({ ...plan, separate: plan.separate.filter((_, i) => i !== index) })
              }
            >
              {a}·{b} 인접 금지 해제
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}

export default function RandomSeats() {
  const [plan, setPlan] = useState(() => initialPlan(pendingGroups()));
  const [mode, setMode] = useState('block');
  const [fixed, setFixed] = useState('');
  const [group, setGroup] = useState(1);
  const [result, setResult] = useState<SeatingResult>();
  const [selected, setSelected] = useState<number[]>([]);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const resultRef = useRef<HTMLElement>(null);
  const { names, duplicates } = parseRoster(plan.roster);
  const dirty = result && result.plan !== plan;
  const hasGroups = plan.groups.length > 0;
  const sizeOptions = Array.from({ length: maxSide }, (_, index) => (
    <option key={index}>{index + 1}</option>
  ));
  const groupOptions = plan.groups.map((_, i) => (
    <option key={i} value={i + 1}>
      {i + 1}조
    </option>
  ));
  useEffect(() => clearPendingGroups(), []);
  useLayoutEffect(() => {
    if (result) resultRef.current?.focus();
  }, [result]);

  function update(next: SeatingPlan) {
    setPlan(next);
    setError('');
    setStatus('');
    setSelected([]);
  }

  function resize(rows: number, columns: number) {
    update({ ...plan, rows, columns, desks: layoutDesks(rows * columns, plan.groups) });
    setStatus('교실 크기에 맞춰 책상 설정을 초기화했어요.');
  }

  function reset() {
    setMode('block');
    setFixed('');
    setGroup(1);
    setResult(undefined);
    update(initialPlan());
    setStatus('명단과 자리 설정을 지웠어요.');
  }

  function configure(index: number) {
    if (mode === 'fix' && !names.includes(fixed)) {
      setError('자리를 고정할 학생을 골라 주세요.');
      return;
    }
    const desks = [...plan.desks];
    const desk = desks[index];
    if (mode === 'zone') desks[index] = { ...desk, zone: group };
    else if (mode === 'fix') desks[index] = { zone: desk.zone, fixed };
    else desks[index] = { zone: desk.zone, blocked: mode === 'block' };
    update({ ...plan, desks });
  }

  function apply(action: () => SeatingResult, message: string) {
    try {
      const next = action();
      setResult(next);
      update(next.plan);
      setStatus(message);
      return true;
    } catch (error) {
      setError(error instanceof Error ? error.message : '자리 조건을 확인해 주세요.');
      setStatus('');
      return false;
    }
  }

  function draw() {
    apply(() => {
      const locked = result?.locked ?? [];
      const frozen = new Map(locked.map((i) => [i, result?.seats[i] ?? null]));
      return { plan, locked, seats: drawSeats(plan, shuffled, frozen) };
    }, `${names.length}명의 자리를 뽑았어요.`);
  }

  function toggleLock() {
    if (!result) return;
    const unlock = selected.every((i) => result.locked.includes(i));
    const locked = unlock
      ? result.locked.filter((i) => !selected.includes(i))
      : [...new Set([...result.locked, ...selected])];
    apply(
      () => ({ ...result, locked }),
      unlock ? '선택한 자리의 잠금을 풀었어요.' : '선택한 자리를 잠갔어요.',
    );
  }

  function rearrange(swap: boolean) {
    if (!result) return;
    apply(
      () => ({ ...result, seats: changeSeats(result, selected, swap, shuffled) }),
      swap ? '두 자리를 바꿨어요.' : '선택한 자리만 다시 뽑았어요.',
    );
  }

  function late(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!result) return;
    const values = new FormData(event.currentTarget);
    if (
      apply(
        () =>
          addStudent(result, String(values.get('student')), Number(values.get('group')), shuffled),
        '빈자리에 한 명을 추가했어요.',
      )
    )
      event.currentTarget.reset();
  }

  function selectSeat(index: number) {
    if (!result || dirty) return;
    if (result.plan.desks[index].blocked || result.plan.desks[index].fixed) {
      setError('고정된 자리나 사용 불가 자리는 위의 책상 설정에서 바꿔 주세요.');
      return;
    }
    setError('');
    setSelected(
      selected.includes(index) ? selected.filter((i) => i !== index) : [...selected, index],
    );
  }

  return (
    <div className={`${form.tool} ${css.tool}`}>
      <section className={form.panel} aria-label="자리 배치 설정">
        {hasGroups ? (
          <>
            <div className={form.panelHeading}>
              <h2>
                조별 명단 <span>{plan.groups.length}개 조</span>
              </h2>
              <button
                type="button"
                className={form.button}
                onClick={() => {
                  setMode('block');
                  setResult(undefined);
                  update({ ...initialPlan(), roster: plan.roster });
                }}
              >
                직접 입력으로 전환
              </button>
            </div>
            <ul className={css.names}>
              {plan.groups.map((members, i) => (
                <li key={i}>
                  <strong>{i + 1}조</strong> {members.join(', ')}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <>
            <label className={form.field}>
              자리 배치 명단
              <textarea
                rows={4}
                value={plan.roster}
                onChange={(event) => update({ ...plan, roster: event.target.value })}
              />
            </label>
            <p className={form.hint}>
              이름을 쉼표나 줄바꿈으로 구분하세요. 조별로 앉으려면{' '}
              <Link className={css.link} href="/tools/random-groups">
                랜덤 조 편성기
              </Link>
              에서 ‘이 조로 자리 배치’를 누르세요.
            </p>
          </>
        )}
        {duplicates.length > 0 && (
          <p className={form.error} role="alert">
            중복된 이름 {duplicates.join(', ')} · 동명이인은 이름 뒤에 번호를 붙여 주세요.
          </p>
        )}
        <div className={styles.threeColumns}>
          <label className={form.field}>
            행 (앞뒤)
            <select
              value={plan.rows}
              disabled={!!result?.locked.length}
              onChange={(event) => resize(Number(event.target.value), plan.columns)}
            >
              {sizeOptions}
            </select>
          </label>
          <label className={form.field}>
            열 (좌우)
            <select
              value={plan.columns}
              disabled={!!result?.locked.length}
              onChange={(event) => resize(plan.rows, Number(event.target.value))}
            >
              {sizeOptions}
            </select>
          </label>
          <label className={form.field}>
            책상 설정
            <select value={mode} onChange={(event) => setMode(event.target.value)}>
              <option value="block">사용 불가</option>
              <option value="clear">사용 가능 · 고정 해제</option>
              <option value="fix">학생 고정</option>
              {hasGroups && <option value="zone">조 구역</option>}
            </select>
          </label>
        </div>
        {mode === 'fix' && (
          <label className={form.field}>
            고정할 학생
            <select
              value={names.includes(fixed) ? fixed : ''}
              onChange={(event) => setFixed(event.target.value)}
            >
              <option value="">이름 선택</option>
              {names.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        )}
        {mode === 'zone' && (
          <label className={form.field}>
            지정할 조
            <select value={group} onChange={(event) => setGroup(Number(event.target.value))}>
              {groupOptions}
            </select>
          </label>
        )}
        <p className={form.hint}>
          설정할 책상을 누르세요. 최대 {maxSide}행 {maxSide}열까지 배치할 수 있어요.{' '}
          {result?.locked.length
            ? '크기를 바꾸려면 결과에서 잠금을 풀어 주세요.'
            : '행이나 열을 바꾸면 책상 설정이 초기화돼요.'}
        </p>
        <StudentConditions plan={plan} names={names} update={update} />
        <div className={styles.row}>
          <button type="button" className={form.primary} onClick={draw}>
            <Shuffle size={18} aria-hidden="true" />
            자리 뽑기
          </button>
          <button className={form.button} type="button" onClick={reset}>
            초기화
          </button>
          <span className={form.hint}>
            {names.length}명 · 사용 가능 {plan.desks.filter((desk) => !desk.blocked).length}석
          </span>
        </div>
        <Desks plan={plan} onSeat={configure} />
        {(!result || dirty) && error && (
          <p role="alert" className={form.error}>
            {error}
          </p>
        )}
      </section>
      <p role="status" className="sr-only">
        {status}
      </p>
      {result && (
        <section
          ref={resultRef}
          tabIndex={-1}
          className={`${form.panel} ${css.result}`}
          aria-labelledby="seat-result"
        >
          <div className={form.panelHeading}>
            <h2 id="seat-result">
              {dirty ? '직전 좌석표' : '좌석표'}{' '}
              <span>{result.seats.filter(Boolean).length}명</span>
            </h2>
            <button type="button" className={form.button} onClick={() => window.print()}>
              <Printer size={18} aria-hidden="true" /> 인쇄
            </button>
          </div>
          {dirty ? (
            <button type="button" className={form.button} onClick={() => update(result.plan)}>
              이 좌석표의 조건으로 돌아가기
            </button>
          ) : (
            <p className={form.hint}>
              바꿀 자리를 누르세요. 선택한 자리는 한 번 더 누르면 해제돼요.
            </p>
          )}
          <Desks plan={result.plan} result={result} selected={selected} onSeat={selectSeat} />
          {!dirty && (
            <>
              <div className={styles.row}>
                <button
                  type="button"
                  className={form.button}
                  disabled={!selected.length}
                  onClick={toggleLock}
                >
                  {selected.length > 0 && selected.every((i) => result.locked.includes(i))
                    ? '잠금 해제'
                    : '선택 자리 잠금'}
                </button>
                <button
                  type="button"
                  className={form.button}
                  disabled={selected.length !== 2}
                  onClick={() => rearrange(true)}
                >
                  두 자리 교환
                </button>
                <button
                  type="button"
                  className={form.button}
                  disabled={selected.length < 2}
                  onClick={() => rearrange(false)}
                >
                  선택한 자리만 다시 뽑기
                </button>
              </div>
              <form className={styles.row} onSubmit={late}>
                <label className={form.field}>
                  늦게 온 학생
                  <input type="text" name="student" required />
                </label>
                {hasGroups && (
                  <label className={form.field}>
                    들어갈 조<select name="group">{groupOptions}</select>
                  </label>
                )}
                <button type="submit" className={form.button}>
                  빈자리에 추가
                </button>
              </form>
              {error && (
                <p role="alert" className={form.error}>
                  {error}
                </p>
              )}
            </>
          )}
        </section>
      )}
    </div>
  );
}
