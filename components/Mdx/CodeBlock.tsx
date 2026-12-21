'use client';

import { useEffect, useId, useRef, useState, type ComponentPropsWithoutRef } from 'react';
import { Check, Copy, WrapText } from 'lucide-react';
import styles from './CodeBlock.module.css';

type Props = ComponentPropsWithoutRef<'pre'> & { 'data-language'?: string };

export function CodeBlock(props: Props) {
  const [wrapped, setWrapped] = useState(false);
  const [status, setStatus] = useState<'복사' | '복사됨' | '직접 복사'>('복사');
  const pre = useRef<HTMLPreElement>(null);
  const reset = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const id = useId();
  const language = props['data-language'] || 'code';

  useEffect(() => () => clearTimeout(reset.current), []);

  async function copy() {
    const code = pre.current?.querySelector('code') ?? pre.current;
    if (!code?.textContent) return;
    clearTimeout(reset.current);
    try {
      await navigator.clipboard.writeText(code.textContent);
      setStatus('복사됨');
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(code);
      selection?.removeAllRanges();
      selection?.addRange(range);
      setStatus('직접 복사');
    }
    clearTimeout(reset.current);
    reset.current = setTimeout(() => setStatus('복사'), 2400);
  }

  return (
    <div className={styles.block} data-wrap={wrapped}>
      <div className={`not-prose ${styles.toolbar}`} data-code-toolbar="">
        <span>{language === 'bash' ? 'Shell' : language.toUpperCase()}</span>
        <button
          type="button"
          aria-pressed={wrapped}
          aria-controls={props.id ?? id}
          onClick={() => {
            setWrapped(!wrapped);
            if (pre.current) pre.current.scrollLeft = 0;
          }}
        >
          <WrapText size={16} aria-hidden /> 줄바꿈
        </button>
        <button type="button" onClick={copy} aria-label="코드 복사">
          {status === '복사됨' ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}
          <span aria-live="polite">{status}</span>
        </button>
      </div>
      <pre {...props} id={props.id ?? id} ref={pre} />
    </div>
  );
}
