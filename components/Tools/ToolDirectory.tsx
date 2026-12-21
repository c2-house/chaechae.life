'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import {
  ChevronRight,
  Search,
  Armchair,
  CalendarCheck,
  FileSpreadsheet,
  FileDiff,
  FilePlus2,
  Scissors,
  GalleryHorizontalEnd,
  Crop,
  Clapperboard,
  CalendarDays,
  Dices,
  Film,
  Globe,
  ImageDown,
  ShieldCheck,
  Tags,
  Timer,
  TimerReset,
  Users,
} from 'lucide-react';
import { toolGroups } from '@/constants/tools';
import styles from './ToolDirectory.module.css';

const icons = {
  stopwatch: Timer,
  'image-resizer': ImageDown,
  'video-frame-extractor': Film,
  'random-groups': Users,
  'random-draw': Dices,
  'time-sum': TimerReset,
  'time-zone-converter': Globe,
  'date-calculator': CalendarDays,
  'unit-price': Tags,
  'photo-privacy': ShieldCheck,
  'random-seats': Armchair,
  'business-day-calculator': CalendarCheck,
  'csv-to-excel': FileSpreadsheet,
  'text-diff': FileDiff,
  'pdf-merge': FilePlus2,
  'pdf-split': Scissors,
  'image-merge': GalleryHorizontalEnd,
  'photo-size': Crop,
  'video-to-gif': Clapperboard,
};

function normalize(text: string) {
  return text
    .normalize('NFC')
    .toLowerCase()
    .replace(/[\s·,-]+/g, '');
}

const entries = toolGroups.flatMap((group) =>
  group.tools.map((tool) => ({
    ...tool,
    group: group.title,
    keywords: normalize([tool.title, tool.description, tool.name, group.title].join(' ')),
  })),
);

export default function ToolDirectory() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('전체');
  const input = useRef<HTMLInputElement>(null);
  const term = normalize(query);
  const results = entries.filter(
    (tool) => (category === '전체' || tool.group === category) && tool.keywords.includes(term),
  );

  function select(value: string) {
    setCategory(value);
    setQuery('');
  }

  return (
    <section aria-label="도구 찾기" className={styles.directory}>
      <div className={styles.controls}>
        <label className={styles.search}>
          <Search size={20} aria-hidden />
          <input
            ref={input}
            type="search"
            aria-label="도구 검색"
            placeholder="도구 이름이나 기능 검색"
            autoComplete="off"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setCategory('전체');
            }}
          />
        </label>
        <div className={styles.groups} role="group" aria-label="도구 분류">
          {['전체', ...toolGroups.map((group) => group.title)].map((name) => (
            <button
              type="button"
              key={name}
              aria-pressed={category === name}
              onClick={() => select(name)}
            >
              {name}
            </button>
          ))}
        </div>
      </div>
      <h2 aria-live="polite" aria-atomic="true">
        {term ? '검색 결과' : category === '전체' ? '전체 도구' : category} {results.length}개
      </h2>
      {results.length === 0 ? (
        <div className={styles.empty}>
          <p>찾는 도구가 없습니다.</p>
          <button
            type="button"
            onClick={() => {
              select('전체');
              input.current?.focus();
            }}
          >
            전체 도구 보기
          </button>
        </div>
      ) : (
        <ul className={styles.list}>
          {results.map((tool) => {
            const Icon = icons[tool.name];
            return (
              <li key={tool.name}>
                <Link href={tool.path} prefetch={false}>
                  <span className={styles.icon}>
                    <Icon size={23} aria-hidden />
                  </span>
                  <span className={styles.text}>
                    <strong>{tool.title}</strong>
                    <span>{tool.description}</span>
                  </span>
                  <ChevronRight size={17} aria-hidden />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
