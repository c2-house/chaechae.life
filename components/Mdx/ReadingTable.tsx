'use client';

import {
  Children,
  isValidElement,
  useState,
  useSyncExternalStore,
  type ComponentPropsWithoutRef,
  type ReactNode,
} from 'react';
import { ChevronDown } from 'lucide-react';
import styles from './ReadingTable.module.css';

const smallScreen = '(max-width: 767px)';
function subscribe(change: () => void) {
  const query = window.matchMedia(smallScreen);
  query.addEventListener('change', change);
  return () => query.removeEventListener('change', change);
}

function elements(children: ReactNode, tag: string) {
  return Children.toArray(children).flatMap((child) =>
    isValidElement<{ children?: ReactNode; rowSpan?: number; colSpan?: number }>(child) &&
    child.type === tag &&
    !child.props.rowSpan &&
    !child.props.colSpan
      ? [child.props.children]
      : [],
  );
}

// Derive both views from the same Markdown cells, preserving inline code and links.
function readRows(children: ReactNode) {
  const heads = elements(children, 'thead');
  const bodies = elements(children, 'tbody');
  if (
    heads.length !== 1 ||
    bodies.length !== 1 ||
    elements(children, 'caption').length ||
    elements(children, 'tfoot').length
  )
    return;
  const headers = elements(heads[0], 'tr');
  if (headers.length !== 1) return;
  const [header] = headers;
  const [body] = bodies;
  const columns = elements(header, 'th');
  const rows = elements(body, 'tr').map((row) => elements(row, 'td'));
  if (columns.length < 3 || !rows.length || rows.some((row) => row.length !== columns.length))
    return;
  return { columns, rows };
}

export default function ReadingTable({ children, ...props }: ComponentPropsWithoutRef<'table'>) {
  const mobile = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(smallScreen).matches,
    () => false,
  );
  const [showRows, setShowRows] = useState<boolean | null>(null);
  const data = mobile ? readRows(children) : undefined;
  const table = (
    <div className={styles.scroll}>
      <table {...props}>{children}</table>
    </div>
  );
  if (!data) return table;
  const { columns, rows } = data;
  // Keep compact comparison tables side by side, and expand wordier explanations.
  const expanded =
    showRows ??
    rows.some((row) =>
      row.some((cell) =>
        Children.toArray(cell).some((child) => typeof child === 'string' && child.length >= 28),
      ),
    );

  return (
    <div className={styles.block}>
      <div className={styles.switcher} data-view-switch="">
        <strong>
          {columns[0]} ({rows.length})
        </strong>
        <div role="group" aria-label="표시 방식">
          <button type="button" aria-pressed={expanded} onClick={() => setShowRows(true)}>
            행별
          </button>
          <button type="button" aria-pressed={!expanded} onClick={() => setShowRows(false)}>
            표
          </button>
        </div>
      </div>
      {expanded ? (
        <div data-row-view="">
          {rows.map(([title, ...cells], index) => (
            <details key={index} open={index === 0}>
              <summary>
                <span>{String(index + 1).padStart(2, '0')}</span>
                <span>{title}</span>
                <ChevronDown size={16} aria-hidden />
              </summary>
              <dl>
                {cells.map((cell, i) => (
                  <div key={i}>
                    <dt>{columns[i + 1]}</dt>
                    <dd>{cell}</dd>
                  </div>
                ))}
              </dl>
            </details>
          ))}
        </div>
      ) : (
        table
      )}
    </div>
  );
}
