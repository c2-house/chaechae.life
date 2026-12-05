'use client';

import { useRef, useState, type FormEvent } from 'react';
import {
  comparePrices,
  priceBasis,
  unitOptions,
  type Product,
  type Unit,
} from '@/lib/tools/unit-price';
import form from './ToolForms.module.css';
import styles from './UtilityTools.module.css';

const newProduct = (id: number) => ({
  id,
  name: '',
  price: '',
  amount: '',
  packs: '1',
  unit: 'g' as Unit,
});

export default function UnitPrice() {
  const [products, setProducts] = useState([newProduct(1), newProduct(2)]);
  const nextId = useRef(3);
  const [groups, setGroups] = useState<ReturnType<typeof comparePrices>>([]);
  const [error, setError] = useState('');

  function update(next: typeof products) {
    setProducts(next);
    setGroups([]);
    setError('');
  }

  function edit(id: number, change: Partial<Product>) {
    update(products.map((item) => (item.id === id ? { ...item, ...change } : item)));
  }

  function compare(event: FormEvent) {
    event.preventDefault();
    try {
      setGroups(comparePrices(products));
      setError('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '입력값을 확인해 주세요.');
    }
  }

  return (
    <div className={form.tool}>
      <form className={form.panel} onSubmit={compare}>
        <h2>비교할 상품</h2>
        <p className={form.hint}>
          500mL 생수 6병이라면 내용량은 500mL, 묶음 수량은 6, 가격은 6병 전체 금액을 입력해요.
        </p>
        {products.map((item, index) => (
          <fieldset key={item.id} className={styles.nestedForm}>
            <legend className="sr-only">상품 {index + 1}</legend>
            <div className={form.panelHeading}>
              <h3>상품 {index + 1}</h3>
              <button
                type="button"
                className={form.button}
                disabled={products.length === 1}
                aria-label={`상품 ${index + 1} 삭제`}
                onClick={() => update(products.filter((product) => product.id !== item.id))}
              >
                삭제
              </button>
            </div>
            <div className={styles.twoColumns}>
              <label className={form.field}>
                상품명 (선택)
                <input
                  value={item.name}
                  onChange={(e) => edit(item.id, { name: e.target.value })}
                />
              </label>
              <label className={form.field}>
                묶음 전체 가격 (원)
                <input
                  required
                  type="text"
                  inputMode="numeric"
                  value={item.price}
                  onChange={(e) => edit(item.id, { price: e.target.value })}
                />
              </label>
            </div>
            <div className={styles.threeColumns}>
              <label className={form.field}>
                낱개 포장당 내용량
                <input
                  required
                  type="text"
                  inputMode="decimal"
                  value={item.amount}
                  onChange={(e) => edit(item.id, { amount: e.target.value })}
                />
              </label>
              <label className={form.field}>
                단위
                <select
                  value={item.unit}
                  onChange={(e) => edit(item.id, { unit: e.target.value as Unit })}
                >
                  {unitOptions.map((unit) => (
                    <option key={unit}>{unit}</option>
                  ))}
                </select>
              </label>
              <label className={form.field}>
                묶음 수량 (포장 수)
                <input
                  required
                  type="text"
                  inputMode="numeric"
                  value={item.packs}
                  onChange={(e) => edit(item.id, { packs: e.target.value })}
                />
              </label>
            </div>
          </fieldset>
        ))}
        <div className={styles.row}>
          <button
            type="button"
            className={form.button}
            onClick={() => update([...products, newProduct(nextId.current++)])}
          >
            상품 추가
          </button>
          <button className={form.primary}>단가 비교</button>
        </div>
        {error && (
          <p className={form.error} role="alert">
            {error}
          </p>
        )}
      </form>
      <div className={styles.output} aria-live="polite">
        {groups.map(({ group, rows }) => (
          <section key={group} className={form.panel}>
            <h2>
              {group} · {priceBasis[group]}당 가격
            </h2>
            <ol className={styles.priceList}>
              {rows.map((row) => (
                <li key={row.index}>
                  <strong>{row.name}</strong>
                  <span>{row.price}</span>
                  {row.label && <span className={form.status}>{row.label}</span>}
                </li>
              ))}
            </ol>
            <p className={form.hint}>반올림 전 단가로 순위를 정해요.</p>
          </section>
        ))}
      </div>
    </div>
  );
}
