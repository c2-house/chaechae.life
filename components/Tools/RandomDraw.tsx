'use client';

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import clsx from 'clsx';
import { Swords } from 'lucide-react';
import {
  battleDuration,
  parseNames,
  planDrawBattle,
  type DrawBattle,
  type Entrant,
} from '@/lib/tools/random';
import CopyResultButton from './CopyResultButton';
import DrawArena from './DrawArena';
import arena from './DrawArena.module.css';
import form from './ToolForms.module.css';
import styles from './UtilityTools.module.css';

type DrawState = {
  history: Entrant[][];
  playback?: { battle: DrawBattle; startedAt: number; finished: boolean };
};

export default function RandomDraw() {
  const [roster, setRoster] = useState('');
  const [excludePrevious, setExcludePrevious] = useState(false);
  const [state, setState] = useState<DrawState>({ history: [] });
  const [error, setError] = useState('');
  const arenaRef = useRef<HTMLElement>(null);
  const { history, playback } = state;
  const playing = Boolean(playback && !playback.finished);
  const latest = history.at(-1);

  const eligible = useMemo(() => {
    const previousWinners = new Set(excludePrevious ? history.flat().map(({ name }) => name) : []);
    return parseNames(roster)
      .map((name, index) => ({ name, number: index + 1 }))
      .filter(({ name }) => !previousWinners.has(name));
  }, [excludePrevious, history, roster]);

  useEffect(() => {
    if (!playback || !playing) return;
    const delay = Math.max(0, playback.startedAt + battleDuration - performance.now());
    const timer = window.setTimeout(() => {
      setState((current) => {
        if (current.playback !== playback) return current;
        return {
          history: [...current.history, playback.battle.winners],
          playback: { ...playback, finished: true },
        };
      });
    }, delay);
    return () => window.clearTimeout(timer);
  }, [playback, playing]);

  function draw(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (playing) return;

    const fields = new FormData(event.currentTarget);
    const count = Number(fields.get('count'));
    if (!eligible.length || count > eligible.length) {
      setError(
        eligible.length
          ? `추첨 가능한 인원은 ${eligible.length}명이에요. 당첨 인원을 줄여 주세요.`
          : '추첨 가능한 사람이 없어요. 명단과 제외 조건을 확인해 주세요.',
      );
      return;
    }
    if (!Number.isSafeInteger(count) || count < 1) {
      setError('당첨 인원은 1 이상의 정수로 입력해 주세요.');
      return;
    }

    const battle = planDrawBattle(eligible, count);
    const startedAt = performance.now();
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setState((current) => ({ ...current, playback: { battle, startedAt, finished: false } }));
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
    if (playback && !playing) setState((current) => ({ history: current.history }));
  }

  return (
    <div className={clsx(form.tool, arena.draw)}>
      <form className={form.panel} onSubmit={draw} onChange={resetPreview}>
        <fieldset className={clsx(form.fields, arena.settings)} disabled={playing}>
          <legend className="sr-only">추첨 설정</legend>
          <div className={arena.rosterField}>
            <label className={form.field}>
              추첨 명단
              <textarea
                name="roster"
                rows={4}
                aria-describedby="draw-roster-help"
                value={roster}
                onChange={(event) => setRoster(event.target.value)}
              />
            </label>
            <p className={form.hint} id="draw-roster-help">
              이름을 쉼표나 줄바꿈으로 구분하세요. 같은 이름은 한 명으로 처리해요.
            </p>
          </div>
          <div className={arena.drawControls}>
            <label className={form.field}>
              당첨 인원
              <input name="count" type="number" min={1} defaultValue={1} required />
            </label>
            <label className={styles.checkbox}>
              <input
                name="excludePrevious"
                type="checkbox"
                checked={excludePrevious}
                onChange={(event) => setExcludePrevious(event.target.checked)}
              />{' '}
              이전 당첨자 제외
            </label>
            {error && (
              <p className={form.error} role="alert">
                {error}
              </p>
            )}
            <button type="submit" className={form.primary}>
              <Swords size={18} aria-hidden="true" /> {playing ? '추첨 진행 중' : '추첨 시작'}
            </button>
          </div>
        </fieldset>
      </form>
      <DrawArena
        arenaRef={arenaRef}
        preview={eligible}
        battle={playback?.battle}
        startedAt={playback?.startedAt}
        finished={playback?.finished}
      />

      <p className="sr-only" role="status">
        {playing
          ? '로봇 대결을 시작했어요.'
          : latest && `추첨 완료. 당첨자 ${latest.map(({ name }) => name).join(', ')}`}
      </p>
      {latest && !playing && (
        <section className={form.panel} aria-labelledby="draw-results">
          <div className={form.panelHeading}>
            <h2 id="draw-results">
              추첨 결과{' '}
              <span>
                {history.length}회차 · {latest.length}명
              </span>
            </h2>
            <CopyResultButton
              text={latest.map(({ number, name }) => `#${number} ${name}`).join('\n')}
            />
          </div>
          <ol className={styles.numbered}>
            {latest.map(({ number, name }) => (
              <li key={number}>
                <span className={arena.resultNumber}>#{number}</span> {name}
              </li>
            ))}
          </ol>
          {history.length > 1 && (
            <details className={styles.history}>
              <summary>이전 추첨 이력 ({history.length - 1}회)</summary>
              <ul className={styles.output}>
                {history
                  .slice(0, -1)
                  .map((round, index) => (
                    <li key={index}>
                      <h3>{index + 1}회차</h3>
                      <ol className={styles.numbered}>
                        {round.map(({ number, name }) => (
                          <li key={number}>
                            <span className={arena.resultNumber}>#{number}</span> {name}
                          </li>
                        ))}
                      </ol>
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
