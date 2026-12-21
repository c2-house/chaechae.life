'use client';

import { useEffect, useRef, useState } from 'react';
import { Hash, Search } from 'lucide-react';
import Sheet from '@/components/Layout/Sheet';
import SearchForm from './SearchForm';
import { TagNavbar } from './Tags';
import styles from './PostList.module.css';

interface Props {
  label?: string;
  count: number;
  currentTab?: string;
  query?: string;
  tags: string[];
}

export default function ListHeader({ label, count, currentTab, query, tags }: Props) {
  const [searching, setSearching] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!searching) return;
    const desktop = window.matchMedia('(min-width: 1024px)');
    const close = () => {
      if (desktop.matches) setSearching(false);
    };
    desktop.addEventListener('change', close);
    return () => desktop.removeEventListener('change', close);
  }, [searching]);

  const cancel = () => {
    setSearching(false);
    requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }));
  };

  return (
    <div className={styles.listHeader}>
      <div className={styles.actions} inert={searching}>
        <h2 className={styles.listLabel}>
          <span title={label}>{label}</span>
          <span className={styles.count}>({count})</span>
        </h2>
        <button
          type="button"
          ref={trigger}
          className={styles.searchButton}
          onClick={() => setSearching(true)}
        >
          <Search size={17} aria-hidden />
          검색
        </button>
        <Sheet
          triggerLabel="태그 목록"
          title="태그로 찾기"
          count={tags.length}
          trigger={
            <>
              <Hash size={17} aria-hidden />
              태그
            </>
          }
          className={styles.tagsButton}
        >
          <TagNavbar tags={tags} currentTab={currentTab} mobile />
        </Sheet>
      </div>
      {searching && <SearchForm query={query} onCancel={cancel} />}
    </div>
  );
}
