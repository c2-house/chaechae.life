'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';
import { ListOrdered, Swords, Trophy } from 'lucide-react';
import clsx from 'clsx';
import type { Entrant } from '@/lib/tools/random';
import { robotHealth, type BattleResult, type BattleSetup } from '@/lib/tools/robot-battle';
import { runArena, type ArenaSnapshot } from './draw-arena-canvas';
import form from './ToolForms.module.css';
import styles from './DrawArena.module.css';

export default function DrawArena({
  arenaRef,
  preview,
  setup,
  finished = false,
  order,
  onFinish,
}: {
  arenaRef: RefObject<HTMLElement | null>;
  preview: Entrant[];
  setup?: BattleSetup;
  finished?: boolean;
  order?: Entrant[];
  onFinish: (setup: BattleSetup, result: BattleResult) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const floor = useRef<HTMLCanvasElement>(null);
  const [snapshot, setSnapshot] = useState<{ setup: BattleSetup; arena: ArenaSnapshot }>();
  const entrants = setup?.entrants ?? preview;
  const arena = snapshot?.setup === setup ? snapshot?.arena : undefined;
  const alive = arena?.alive ?? entrants.length;
  const playing = Boolean(setup && !finished);
  const finalExchange = playing && setup && alive === setup.winnerCount + 1;
  const dueling = playing && arena?.dueling;
  const lastExit = arena?.latestExit;
  const ranks = new Map(order?.map(({ number }, index) => [number, index + 1]));

  useEffect(() => {
    if (!canvas.current || !floor.current) return;
    return runArena(
      canvas.current,
      floor.current,
      entrants,
      setup,
      (arena) => {
        if (setup) setSnapshot({ setup, arena });
      },
      (result) => {
        if (setup) onFinish(setup, result);
      },
    );
  }, [entrants, onFinish, setup]);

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
          {lastExit && lastExit.reason === 'ring-out' && (
            <span className={styles.ringOut}>{lastExit.name} 링아웃</span>
          )}
          {finalExchange && (
            <span className={styles.finalExchange}>
              <Swords size={16} aria-hidden="true" /> {dueling ? '연속 공방' : '마지막 승부'}
            </span>
          )}
          {order ? (
            <a href="#draw-results" className={styles.resultLink}>
              <ListOrdered size={16} aria-hidden="true" /> 순서 보기
            </a>
          ) : (
            finished &&
            setup && (
              <span className={styles.arenaWinners}>
                <Trophy size={16} aria-hidden="true" />{' '}
                {setup.winnerCount === 1 ? '최후의 승자' : `최후의 ${setup.winnerCount}인`}
              </span>
            )
          )}
        </div>
      </header>

      <div className={styles.stage}>
        <canvas ref={canvas} className={styles.canvas} aria-hidden="true" />
        <canvas ref={floor} className={styles.arenaFloor} aria-hidden="true" />
        {!entrants.length && <p className={styles.empty}>명단을 입력하면 로봇이 입장해요.</p>}
      </div>

      <p className="sr-only" role="status">
        {playing && lastExit && (
          <>
            {lastExit.name} {lastExit.reason === 'ring-out' ? '링아웃' : '탈락'}. {alive}대 생존.
          </>
        )}
        {dueling
          ? ' 두 로봇이 연속 공방을 벌이고 있어요.'
          : finalExchange && ' 한 대가 더 탈락하면 추첨이 끝나요.'}
      </p>

      {entrants.length > 0 && (
        <ul className={styles.entryGrid} aria-label="참가 로봇 상태">
          {entrants.map(({ number, name }) => {
            const fighter = arena?.fighters.get(number);
            const life = fighter?.health ?? robotHealth;
            const rank = ranks.get(number);
            const status = rank
              ? rank === 1
                ? 'winner'
                : 'ranked'
              : life === 0
                ? 'out'
                : finished
                  ? 'winner'
                  : 'active';
            return (
              <li key={number} data-status={status} data-health={life}>
                <span className={styles.robotName}>{name}</span>
                {rank ? (
                  <span className={styles.robotStatus}>{rank}위</span>
                ) : status === 'out' || status === 'winner' ? (
                  <span className={styles.robotStatus}>
                    {status === 'winner'
                      ? '당첨'
                      : fighter?.eliminated?.reason === 'ring-out'
                        ? '링아웃'
                        : '탈락'}
                  </span>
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
