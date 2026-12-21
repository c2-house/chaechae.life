'use client';

import { useId } from 'react';
import Form from 'next/form';
import { Search } from 'lucide-react';
import styles from './PostList.module.css';

interface Props {
  query?: string;
  onCancel?: () => void;
}

export default function SearchForm({ query = '', onCancel }: Props) {
  const id = useId();
  return (
    <Form
      key={query}
      action="/blog/search"
      role="search"
      className={onCancel ? styles.mobileForm : styles.searchForm}
      onKeyDown={(event) => {
        if (!onCancel || event.nativeEvent.isComposing || event.keyCode === 229) return;
        if (event.key === 'Escape') {
          event.preventDefault();
          onCancel();
        }
      }}
      onSubmit={(event) => {
        const input = event.currentTarget.elements.namedItem('query') as HTMLInputElement;
        input.value = input.value.trim();
        if (!input.value) {
          event.preventDefault();
          input.focus();
        } else if (onCancel && input.value === query) {
          event.preventDefault();
          onCancel();
        }
      }}
    >
      <label htmlFor={id}>
        <Search size={onCancel ? 18 : 16} aria-hidden />
        <input
          id={id}
          name="query"
          type="search"
          autoFocus={!!onCancel}
          defaultValue={query}
          autoComplete="off"
          enterKeyHint="search"
          aria-label="글 제목 검색"
          placeholder="제목으로 검색"
        />
      </label>
      {onCancel && (
        <button type="button" onClick={onCancel}>
          취소
        </button>
      )}
    </Form>
  );
}
