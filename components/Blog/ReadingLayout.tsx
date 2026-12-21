'use client';

import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { Check, List, Undo2 } from 'lucide-react';
import Sheet from '@/components/Layout/Sheet';
import styles from './ReadingLayout.module.css';

type Chapter = { id: string; label: string; nested: boolean };

interface ReturnPoint {
  anchor: HTMLElement;
  chapterId?: string;
  offset: number;
  hash: string;
}

function articleHeadings(article: HTMLElement) {
  const toc = article.querySelector('#목차 + :is(ol, ul)');
  if (!toc) {
    return Array.from(article.querySelectorAll<HTMLElement>('h2[id],h3[id]')).filter(
      (h) => h.id !== '목차' && h.id !== '참고자료',
    );
  }
  // Respect the generated TOC, including duplicate heading slugs and Korean fragments.
  return Array.from(toc.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')).flatMap((a) => {
    const target = document.getElementById(decodeURIComponent(a.hash.slice(1)));
    return target && article.contains(target) ? [target] : [];
  });
}

const readingLine = 110;

// Store a visible block so late-loading media or ads within the same chapter
// can move the page without losing the reader's place.
function readingAnchor(article: HTMLElement) {
  const blocks = article.querySelectorAll<HTMLElement>(':scope > section > :not(ins, script)');
  for (const block of blocks) {
    const rect = block.getBoundingClientRect();
    if (rect.height && rect.bottom >= readingLine) return block;
  }
  return article;
}

function setFragment(hash: string) {
  const url = new URL(window.location.href);
  url.hash = hash;
  window.history.replaceState(null, '', url);
}

export default function ReadingLayout({
  filters,
  children,
}: {
  filters: ReactNode;
  children: ReactNode;
}) {
  const main = useRef<HTMLElement>(null);
  const progress = useRef<HTMLSpanElement>(null);
  const desktopList = useRef<HTMLDivElement>(null);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [current, setCurrent] = useState(-1);
  const [visible, setVisible] = useState(false);
  const [searching, setSearching] = useState(false);
  const [previous, setPrevious] = useState<ReturnPoint | null>(null);

  useEffect(() => {
    const article = main.current?.querySelector('article');
    if (!article) return;
    const headings = articleHeadings(article);
    if (headings.length < 2) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = article.getBoundingClientRect();
      const active = headings.reduce(
        (index, heading, i) =>
          Math.round(heading.getBoundingClientRect().top) <= readingLine ? i : index,
        -1,
      );
      setCurrent(active);
      setVisible(active >= 0 && rect.bottom > readingLine);
      const ratio = Math.min(
        1,
        Math.max(0, -rect.top / Math.max(1, rect.height - window.innerHeight)),
      );
      if (progress.current) progress.current.style.transform = `scaleX(${ratio})`;
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(article);
    const init = requestAnimationFrame(() => {
      setChapters(
        headings.map((h) => ({
          id: h.id,
          label: h.textContent?.trim() || h.id,
          nested: h.tagName === 'H3',
        })),
      );
      schedule();
    });
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(init);
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    const panel = desktopList.current;
    const active = panel?.querySelector('[aria-current]');
    if (!panel || !active || searching || panel.contains(document.activeElement)) return;
    const box = panel.getBoundingClientRect();
    const target = active.getBoundingClientRect();
    if (target.top < box.top || target.bottom > box.bottom) {
      panel.scrollTop += target.top - box.top - (box.height - target.height) / 2;
    }
  }, [current, searching, chapters]);

  function visit(event: MouseEvent<HTMLAnchorElement>, id: string) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0)
      return;
    const target = document.getElementById(id);
    const article = target?.closest('article');
    if (!target || !article) return;
    event.preventDefault();
    event.currentTarget.closest('dialog')?.close();
    const anchor = readingAnchor(article);
    setPrevious({
      anchor,
      chapterId: chapters[current]?.id,
      offset: anchor.getBoundingClientRect().top,
      hash: window.location.hash,
    });
    setFragment(id);
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'start', behavior: 'instant' });
  }

  function restore() {
    if (!previous) return;
    const anchor = previous.anchor;
    const heading = previous.chapterId
      ? document.getElementById(previous.chapterId)
      : main.current?.querySelector('article');
    setFragment(previous.hash);
    window.scrollBy({
      top: anchor.getBoundingClientRect().top - previous.offset,
      behavior: 'instant',
    });
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
    setPrevious(null);
  }

  function outline(mobile: boolean) {
    return (
      <nav aria-label="글 목차" className={mobile ? styles.mobileList : styles.desktopList}>
        {chapters.map(({ id, label, nested }, index) => (
          <a
            key={id}
            href={`#${encodeURIComponent(id)}`}
            data-nested={nested}
            aria-current={index === current ? 'location' : undefined}
            onClick={(event) => visit(event, id)}
          >
            {mobile && <span>{String(index + 1).padStart(2, '0')}</span>}
            {label}
            {mobile && index === current && <Check size={17} aria-hidden />}
          </a>
        ))}
      </nav>
    );
  }

  const showOutline = chapters.length > 0 && !searching;
  const returnButton = previous && (
    <button
      type="button"
      className={styles.back}
      onClick={restore}
      aria-label="읽던 위치로 돌아가기"
      title="읽던 위치로 돌아가기"
    >
      <Undo2 size={18} aria-hidden />
      <span>읽던 위치로</span>
    </button>
  );

  return (
    <div className="container-lg block lg:flex lg:gap-6">
      <aside className={styles.sidebar}>
        {chapters.length > 0 && (
          <div className={styles.tabs} role="group" aria-label="사이드바 보기">
            <button type="button" aria-pressed={!searching} onClick={() => setSearching(false)}>
              이 글의 목차
            </button>
            <button type="button" aria-pressed={searching} onClick={() => setSearching(true)}>
              다른 글 찾기
            </button>
          </div>
        )}
        {showOutline && returnButton}
        <div className={styles.panel} ref={desktopList}>
          {showOutline ? outline(false) : filters}
        </div>
      </aside>
      <div className={styles.progress} hidden={!visible}>
        {returnButton}
        <Sheet
          triggerLabel="목차"
          title="목차"
          trigger={
            <>
              <List size={19} aria-hidden />
              목차
            </>
          }
          className={styles.open}
        >
          {outline(true)}
        </Sheet>
        <span className={styles.current}>{chapters[current]?.label}</span>
        <span className={styles.part}>
          {current + 1} / {chapters.length}
        </span>
        <span ref={progress} className={styles.bar} aria-hidden />
      </div>
      <main ref={main} className="min-h-screen min-w-0 flex-1">
        {children}
      </main>
    </div>
  );
}
