'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { Flag, Maximize, Minimize, Pause, Play, RotateCcw } from 'lucide-react';
import styles from './Tools.module.css';

interface Lap {
  number: number;
  split: number;
  total: number;
}

const pad = (value: number, length = 2) => String(value).padStart(length, '0');

const formatTime = (ms: number) => {
  const centiseconds = Math.floor(ms / 10) % 100;
  const seconds = Math.floor(ms / 1000) % 60;
  const minutes = Math.floor(ms / 60000) % 60;
  const hours = Math.floor(ms / 3600000);
  const base = `${pad(minutes)}:${pad(seconds)}.${pad(centiseconds)}`;
  return hours > 0 ? `${pad(hours)}:${base}` : base;
};

const Stopwatch = () => {
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [laps, setLaps] = useState<Lap[]>([]);

  const startRef = useRef(0); // performance.now() at the latest start, minus accumulated time
  const elapsedRef = useRef(0);
  const rootRef = useRef<HTMLElement>(null);

  // `native` uses the Fullscreen API; `fallback` covers the viewport with CSS
  // for browsers without element fullscreen (e.g. iPhone Safari).
  const [fullscreen, setFullscreen] = useState<'off' | 'native' | 'fallback'>('off');

  useEffect(() => {
    const onChange = () => {
      setFullscreen((prev) => {
        if (document.fullscreenElement === rootRef.current) return 'native';
        return prev === 'native' ? 'off' : prev;
      });
    };
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  useEffect(() => {
    if (fullscreen !== 'fallback') return;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = overflow;
    };
  }, [fullscreen]);

  const toggleFullscreen = useCallback(async () => {
    if (fullscreen === 'native') {
      await document.exitFullscreen().catch(() => {});
      return;
    }
    if (fullscreen === 'fallback') {
      setFullscreen('off');
      return;
    }
    const el = rootRef.current;
    if (el?.requestFullscreen && document.fullscreenEnabled) {
      try {
        await el.requestFullscreen();
        return;
      } catch {
        // fall through to the CSS fallback
      }
    }
    setFullscreen('fallback');
  }, [fullscreen]);

  useEffect(() => {
    if (!running) return;
    let frame = 0;
    const tick = () => {
      elapsedRef.current = performance.now() - startRef.current;
      setElapsed(elapsedRef.current);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running]);

  const toggle = useCallback(() => {
    if (running) {
      elapsedRef.current = performance.now() - startRef.current;
      setElapsed(elapsedRef.current);
      setRunning(false);
    } else {
      startRef.current = performance.now() - elapsedRef.current;
      setRunning(true);
    }
  }, [running]);

  const addLap = useCallback(() => {
    if (!running) return;
    const total = performance.now() - startRef.current;
    setLaps((prev) => {
      const previousTotal = prev[0]?.total ?? 0;
      return [{ number: prev.length + 1, split: total - previousTotal, total }, ...prev];
    });
  }, [running]);

  const reset = useCallback(() => {
    elapsedRef.current = 0;
    setElapsed(0);
    setRunning(false);
    setLaps([]);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('button, a, input, textarea, select, [contenteditable]')) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      // Use physical key codes so shortcuts work with a Korean (or any) keyboard layout.
      if (event.code === 'Space') {
        event.preventDefault();
        toggle();
      } else if (event.code === 'KeyL') {
        addLap();
      } else if (event.code === 'KeyR' && !running) {
        reset();
      } else if (event.code === 'KeyF') {
        toggleFullscreen();
      } else if (event.key === 'Escape' && fullscreen === 'fallback') {
        setFullscreen('off');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggle, addLap, reset, running, toggleFullscreen, fullscreen]);

  const splits = laps.map((lap) => lap.split);
  const best = laps.length > 1 ? Math.min(...splits) : null;
  const worst = laps.length > 1 ? Math.max(...splits) : null;
  const canReset = elapsed > 0 && !running;

  return (
    <section
      ref={rootRef}
      className={clsx(
        styles.stopwatch,
        fullscreen !== 'off' && styles.fullscreen,
        fullscreen === 'fallback' && styles.fullscreenFallback,
      )}
      aria-label="스톱워치"
    >
      <div className={styles.display}>
        <button
          type="button"
          onClick={toggleFullscreen}
          className={styles.fullscreenButton}
          aria-label={fullscreen === 'off' ? '전체 화면으로 보기' : '전체 화면 종료'}
          title={fullscreen === 'off' ? '전체 화면 (F)' : '전체 화면 종료 (F)'}
        >
          {fullscreen === 'off' ? (
            <Maximize size={20} aria-hidden="true" />
          ) : (
            <Minimize size={20} aria-hidden="true" />
          )}
        </button>
        <p className={styles.time} role="timer" aria-live="off">
          {formatTime(elapsed)}
        </p>
        <p className={styles.status}>{running ? '측정 중' : elapsed > 0 ? '일시정지' : '준비'}</p>
      </div>

      <div className={styles.controls}>
        <button
          type="button"
          onClick={running ? addLap : reset}
          disabled={running ? false : !canReset}
          className={styles.secondaryButton}
        >
          {running ? (
            <>
              <Flag size={19} aria-hidden="true" /> 랩
            </>
          ) : (
            <>
              <RotateCcw size={19} aria-hidden="true" /> 초기화
            </>
          )}
        </button>
        <button type="button" onClick={toggle} className={styles.startButton}>
          {running ? (
            <>
              <Pause size={21} aria-hidden="true" /> 일시정지
            </>
          ) : (
            <>
              <Play size={21} aria-hidden="true" /> {elapsed > 0 ? '계속' : '시작'}
            </>
          )}
        </button>
      </div>

      {laps.length > 0 && (
        <ol className={styles.laps} aria-label="랩 기록">
          {laps.map((lap) => (
            <li
              key={lap.number}
              className={clsx(
                styles.lap,
                lap.split === best && styles.bestLap,
                lap.split === worst && styles.worstLap,
              )}
            >
              <span className={styles.lapNumber}>랩 {lap.number}</span>
              <span className={styles.lapSplit}>{formatTime(lap.split)}</span>
              <span className={styles.lapTotal}>{formatTime(lap.total)}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
};

export default Stopwatch;
