'use client';

import { useCallback, useMemo, useRef, useState, type FormEvent } from 'react';
import clsx from 'clsx';
import { Plus, Swords } from 'lucide-react';
import { numberedNames, parseNames, type Entrant } from '@/lib/tools/random';
import type { BattleResult, BattleSetup } from '@/lib/tools/robot-battle';
import CopyResultButton from './CopyResultButton';
import DrawArena from './DrawArena';
import arena from './DrawArena.module.css';
import form from './ToolForms.module.css';
import styles from './UtilityTools.module.css';

type DrawMode = 'winners' | 'order';
type OrderDirection = 'winner-first' | 'first-out-first';
type DrawFormat = { mode: 'winners' } | { mode: 'order'; direction: OrderDirection };
type DrawRound = DrawFormat & { entries: Entrant[] };
type DrawState = {
  history: DrawRound[];
  round?: DrawFormat & { setup: BattleSetup; finished: boolean };
};

function entriesInOrder(round: DrawRound) {
  return round.mode === 'order' && round.direction === 'first-out-first'
    ? [...round.entries].reverse()
    : round.entries;
}

function OrderDirectionField({
  label,
  direction,
  onChange,
}: {
  label: string;
  direction: OrderDirection;
  onChange: (direction: OrderDirection) => void;
}) {
  return (
    <label className={form.field}>
      {label}
      <select
        value={direction}
        onChange={(event) => onChange(event.currentTarget.value as OrderDirection)}
      >
        <option value="winner-first">승자부터</option>
        <option value="first-out-first">먼저 탈락한 사람부터</option>
      </select>
    </label>
  );
}

function ResultList({ mode, entries }: { mode: DrawMode; entries: Entrant[] }) {
  if (mode === 'order') {
    return (
      <ol className={clsx(styles.numbered, arena.orderedResults)}>
        {entries.map(({ number, name }) => (
          <li key={number}>{name}</li>
        ))}
      </ol>
    );
  }

  return (
    <ul className={arena.drawResults}>
      {entries.map(({ number, name }) => (
        <li key={number}>{name}</li>
      ))}
    </ul>
  );
}

export default function RandomDraw() {
  const [mode, setMode] = useState<DrawMode>('winners');
  const [orderDirection, setOrderDirection] = useState<OrderDirection>('winner-first');
  const [roster, setRoster] = useState('');
  const [count, setCount] = useState('1');
  const [excludePrevious, setExcludePrevious] = useState(false);
  const [state, setState] = useState<DrawState>({ history: [] });
  const [error, setError] = useState('');
  const [rangeFeedback, setRangeFeedback] = useState<{ message: string; failed?: boolean }>();
  const arenaRef = useRef<HTMLElement>(null);
  const { history, round } = state;
  const playing = Boolean(round && !round.finished);
  const ordering = mode === 'order';
  const latest = history.at(-1);
  const latestEntries = latest ? entriesInOrder(latest) : [];

  const eligible = useMemo(() => {
    const previousWinners = new Set(
      !ordering && excludePrevious
        ? history
            .filter((round) => round.mode === 'winners')
            .flatMap((round) => round.entries.map(({ name }) => name))
        : [],
    );
    return parseNames(roster)
      .map((name, index) => ({ name, number: index + 1 }))
      .filter(({ name }) => !previousWinners.has(name));
  }, [excludePrevious, history, ordering, roster]);

  const finish = useCallback((setup: BattleSetup, result: BattleResult) => {
    setState((current) => {
      if (current.round?.setup !== setup || current.round.finished) return current;
      const completed: DrawRound =
        current.round.mode === 'order'
          ? { mode: 'order', direction: current.round.direction, entries: result.order }
          : { mode: 'winners', entries: result.winners };
      return {
        history: [...current.history, completed],
        round: { ...current.round, finished: true },
      };
    });
  }, []);

  function changeOrderDirection(direction: OrderDirection) {
    setOrderDirection(direction);
    setState((current) => {
      const result = current.history.at(-1);
      if (result?.mode !== 'order' || result.direction === direction) return current;
      return { ...current, history: [...current.history.slice(0, -1), { ...result, direction }] };
    });
  }

  function draw(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (playing) return;

    const winnerCount = ordering ? 1 : Number(count);
    if (!eligible.length) {
      setError(
        ordering
          ? '참가할 사람이 없어요. 명단을 확인해 주세요.'
          : '추첨 가능한 사람이 없어요. 명단과 제외 조건을 확인해 주세요.',
      );
      return;
    }
    if (!Number.isSafeInteger(winnerCount) || winnerCount < 1) {
      setError('당첨 인원은 1 이상의 정수로 입력해 주세요.');
      return;
    }
    if (winnerCount > eligible.length) {
      setError('추첨 가능한 인원은 ' + eligible.length + '명이에요. 당첨 인원을 줄여 주세요.');
      return;
    }

    const seed = crypto.getRandomValues(new Uint32Array(1))[0];
    const setup = { entrants: eligible, winnerCount, seed };
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const format: DrawFormat = ordering
      ? { mode: 'order', direction: orderDirection }
      : { mode: 'winners' };
    setState((current) => ({ ...current, round: { ...format, setup, finished: false } }));
    setError('');

    const element = arenaRef.current;
    if (element) {
      element.focus({ preventScroll: true });
      if (element.getBoundingClientRect().bottom > window.innerHeight) {
        element.scrollIntoView({ block: 'start', behavior: reduceMotion ? 'instant' : 'smooth' });
      }
    }
  }

  function resetPreview() {
    setError('');
    if (round && !playing) setState((current) => ({ history: current.history }));
  }

  function addRange(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (playing) return;

    const fields = new FormData(event.currentTarget);
    const generated = numberedNames(
      Number(fields.get('start')),
      Number(fields.get('end')),
      String(fields.get('suffix') ?? ''),
    );
    if (generated.error !== undefined) {
      setRangeFeedback({ message: generated.error, failed: true });
      return;
    }

    const existing = new Set(parseNames(roster));
    const added = generated.names.filter((name) => !existing.has(name));
    if (!added.length) {
      setRangeFeedback({ message: '이미 명단에 있는 항목이에요.' });
      return;
    }

    const separator = roster && !roster.endsWith('\n') ? '\n' : '';
    setRoster(roster + separator + added.join('\n'));
    resetPreview();
    setRangeFeedback({ message: added.length + '개를 명단에 추가했어요.' });
  }

  return (
    <div className={clsx(form.tool, arena.draw)}>
      <section className={clsx(form.panel, arena.settings)} aria-label="추첨 설정">
        <label className={clsx(form.field, arena.modeField)}>
          추첨 방식
          <select
            value={mode}
            disabled={playing}
            onChange={(event) => {
              setMode(event.target.value as DrawMode);
              resetPreview();
            }}
          >
            <option value="winners">당첨자 뽑기</option>
            <option value="order">순서 정하기</option>
          </select>
        </label>

        <div className={arena.rosterField}>
          <label className={form.field}>
            {ordering ? '참가 명단' : '추첨 명단'}
            <textarea
              name="roster"
              rows={4}
              aria-describedby="draw-roster-help"
              disabled={playing}
              value={roster}
              onChange={(event) => {
                setRoster(event.target.value);
                setRangeFeedback(undefined);
                resetPreview();
              }}
            />
          </label>
          <p className={form.hint} id="draw-roster-help">
            이름을 쉼표나 줄바꿈으로 구분하세요. 같은 이름은 한 명으로 처리해요.
          </p>
          <form
            className={arena.rangeForm}
            onSubmit={addRange}
            onChange={() => setRangeFeedback(undefined)}
          >
            <fieldset className={arena.range} disabled={playing}>
              <legend>번호로 명단 만들기</legend>
              <div className={arena.rangeFields}>
                <label className={form.field}>
                  시작 번호
                  <input name="start" type="number" step={1} defaultValue={1} required />
                </label>
                <label className={form.field}>
                  끝 번호
                  <input name="end" type="number" step={1} placeholder="30" required />
                </label>
                <label className={form.field}>
                  붙일 글자 <span className="sr-only">(선택)</span>
                  <input name="suffix" placeholder="조" />
                </label>
                <button className={form.button} type="submit">
                  <Plus size={16} aria-hidden="true" /> 명단에 추가
                </button>
              </div>
              {rangeFeedback && (
                <p
                  className={rangeFeedback.failed ? form.error : form.status}
                  role={rangeFeedback.failed ? 'alert' : 'status'}
                >
                  {rangeFeedback.message}
                </p>
              )}
            </fieldset>
          </form>
        </div>

        <form className={arena.drawAction} onSubmit={draw}>
          <fieldset className={arena.drawControls} disabled={playing}>
            <legend className="sr-only">추첨 실행</legend>
            {ordering ? (
              <OrderDirectionField
                label="순서 기준"
                direction={orderDirection}
                onChange={changeOrderDirection}
              />
            ) : (
              <>
                <label className={form.field}>
                  당첨 인원
                  <input
                    name="count"
                    type="number"
                    min={1}
                    value={count}
                    onChange={(event) => {
                      setCount(event.target.value);
                      resetPreview();
                    }}
                    required
                  />
                </label>
                <label className={styles.checkbox}>
                  <input
                    name="excludePrevious"
                    type="checkbox"
                    checked={excludePrevious}
                    onChange={(event) => {
                      setExcludePrevious(event.target.checked);
                      resetPreview();
                    }}
                  />
                  이전 당첨자 제외
                </label>
              </>
            )}
            {error && (
              <p className={form.error} role="alert">
                {error}
              </p>
            )}
            <button type="submit" className={form.primary}>
              <Swords size={18} aria-hidden="true" />{' '}
              {ordering ? '순서 뽑기' : playing ? '추첨 진행 중' : '추첨 시작'}
            </button>
          </fieldset>
        </form>
      </section>

      <DrawArena
        arenaRef={arenaRef}
        preview={eligible}
        setup={round?.setup}
        finished={round?.finished}
        order={round?.finished && round.mode === 'order' ? latest?.entries : undefined}
        onFinish={finish}
      />

      <p className="sr-only" role="status">
        {playing
          ? '로봇 대결을 시작했어요.'
          : latest?.mode === 'order'
            ? '첫 순서는 ' + latestEntries[0]?.name + '입니다.'
            : latest && '추첨 완료. 당첨자 ' + latest.entries.map(({ name }) => name).join(', ')}
      </p>
      {latest && !playing && (
        <section className={form.panel} aria-labelledby="draw-results">
          <div className={form.panelHeading}>
            <h2 id="draw-results" className={arena.resultTitle}>
              {latest.mode === 'order' ? '순서' : '추첨 결과'}{' '}
              <span>
                {history.length}회차 · {latest.entries.length}
                {latest.mode === 'order' ? '개' : '명'}
              </span>
            </h2>
            <div className={arena.resultActions}>
              {latest.mode === 'order' && (
                <OrderDirectionField
                  label="결과 순서"
                  direction={latest.direction}
                  onChange={changeOrderDirection}
                />
              )}
              <CopyResultButton
                label={latest.mode === 'order' ? '순서 복사' : '결과 복사'}
                text={latestEntries
                  .map(({ name }, index) =>
                    latest.mode === 'order' ? index + 1 + '. ' + name : name,
                  )
                  .join('\n')}
              />
            </div>
          </div>
          <ResultList mode={latest.mode} entries={latestEntries} />
          {history.length > 1 && (
            <details className={styles.history}>
              <summary>이전 추첨 이력 ({history.length - 1}회)</summary>
              <ul className={styles.output}>
                {history
                  .slice(0, -1)
                  .map((result, index) => (
                    <li key={index}>
                      <h3>
                        {index + 1}회차 · {result.mode === 'order' ? '순서' : '당첨자'}
                      </h3>
                      <ResultList mode={result.mode} entries={entriesInOrder(result)} />
                    </li>
                  ))
                  .reverse()}
              </ul>
            </details>
          )}
        </section>
      )}
    </div>
  );
}
