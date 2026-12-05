'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';
import { Timer, Trophy } from 'lucide-react';
import clsx from 'clsx';
import { battleDuration, robotHealth, type DrawBattle, type Entrant } from '@/lib/tools/random';
import { runArena } from './draw-arena-canvas';
import form from './ToolForms.module.css';
import styles from './DrawArena.module.css';

export default function DrawArena({
  arenaRef,
  preview,
  battle,
  startedAt,
  finished = false,
}: {
  arenaRef: RefObject<HTMLElement | null>;
  preview: Entrant[];
  battle?: DrawBattle;
  startedAt?: number;
  finished?: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [clock, setClock] = useState<{ start: number; elapsed: number }>();
  const entrants = battle?.entrants ?? preview;
  const elapsed = finished ? battleDuration : clock?.start === startedAt ? clock?.elapsed ?? 0 : 0;
  const left = Math.ceil((battleDuration - elapsed) / 1000);
  const health = new Map<number, number>();
  for (const strike of battle?.strikes ?? []) {
    if (strike.at > elapsed) break;
    health.set(strike.target, strike.health);
  }
  const alive = entrants.length - [...health.values()].filter((value) => value === 0).length;
  const winnerCount = finished && battle ? battle.winners.length : 0;
  const playing = Boolean(battle && !finished);

  useEffect(() => {
    if (!canvas.current) return;
    const playback = battle && startedAt !== undefined ? { battle, startedAt } : undefined;
    return runArena(canvas.current, entrants, playback);
  }, [battle, entrants, startedAt]);

  useEffect(() => {
    if (startedAt === undefined || finished) return;
    const timer = window.setInterval(() => {
      setClock({
        start: startedAt,
        elapsed: Math.min(battleDuration, performance.now() - startedAt),
      });
    }, 100);
    return () => window.clearInterval(timer);
  }, [finished, startedAt]);

  return (
    <section
      className={clsx(form.panel, styles.arena)}
      ref={arenaRef}
      tabIndex={-1}
      aria-labelledby="draw-arena-title"
    >
      <header className={styles.arenaHeader}>
        <h2 id="draw-arena-title">로봇 경기장</h2>
        <div className={styles.scoreboard}>
          <span>
            남은 로봇{' '}
            <strong>
              {alive} / {entrants.length}
            </strong>
          </span>
          {playing && (
            <span>
              <Timer size={16} aria-hidden="true" /> <span className="sr-only">남은 시간 </span>
              <strong>00:{String(left).padStart(2, '0')}</strong>
            </span>
          )}
          {finished && (
            <span className={styles.arenaWinners}>
              <Trophy size={16} aria-hidden="true" />{' '}
              {winnerCount === 1 ? '최후의 승자' : `최후의 ${winnerCount}인`}
            </span>
          )}
        </div>
      </header>

      <div className={styles.stage}>
        <canvas ref={canvas} className={styles.canvas} aria-hidden="true" />
        {!entrants.length && <p className={styles.empty}>명단을 입력하면 로봇이 입장해요.</p>}
      </div>

      {entrants.length > 0 && (
        <ul className={styles.entryGrid} aria-label="참가 로봇 상태">
          {entrants.map(({ number, name }) => {
            const life = health.get(number) ?? robotHealth;
            const status = life === 0 ? 'out' : finished ? 'winner' : 'active';
            return (
              <li key={number} data-status={status} data-health={life}>
                <b className={styles.robotNumber} data-mascot={number % 2 ? 'eko' : 'mingke'}>
                  #{number}
                </b>
                <span className={styles.robotName}>{name}</span>
                {status === 'out' || status === 'winner' ? (
                  <span className={styles.robotStatus}>{status === 'out' ? '탈락' : '당첨'}</span>
                ) : (
                  playing && (
                    <span className={styles.meter}>
                      <span className="sr-only">
                        체력 {life} / {robotHealth}
                      </span>
                      {Array.from({ length: robotHealth }, (_, index) => (
                        <i key={index} data-filled={index < life} />
                      ))}
                    </span>
                  )
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
