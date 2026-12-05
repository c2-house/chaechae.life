const units = {
  g: { group: '무게', factor: 1 },
  kg: { group: '무게', factor: 1000 },
  mL: { group: '부피', factor: 1 },
  L: { group: '부피', factor: 1000 },
  개: { group: '수량', factor: 1 },
} as const;

export type Unit = keyof typeof units;
export const unitOptions = Object.keys(units) as Unit[];
export const priceBasis = { 무게: '100g', 부피: '100mL', 수량: '1개' } as const;

export type Product = {
  name: string;
  price: string;
  amount: string;
  packs: string;
  unit: Unit;
};

function productRate(product: Product, index: number) {
  const name = product.name.trim() || `상품 ${index + 1}`;
  if (!/^\d{1,12}$/.test(product.price))
    throw new Error(`${name}의 묶음 가격을 12자리 이하의 원 단위 정수로 입력해 주세요.`);
  if (!/^\d{1,12}$/.test(product.packs) || Number(product.packs) === 0)
    throw new Error(`${name}의 묶음 수량을 1 이상의 12자리 이하 정수로 입력해 주세요.`);
  if (!/^\d{1,12}(?:\.\d{1,6})?$/.test(product.amount) || Number(product.amount) === 0)
    throw new Error(
      `${name}의 낱개 포장당 내용량을 0보다 크게 입력해 주세요 (정수 12자리, 소수 6자리까지).`,
    );
  if (product.unit === '개' && /\.\d*[1-9]/.test(product.amount))
    throw new Error(`${name}의 개수를 정수로 입력해 주세요.`);

  const { group, factor } = units[product.unit];
  const [whole, fraction = ''] = product.amount.split('.');
  const scaledAmount = BigInt(whole + fraction.padEnd(6, '0'));
  const denominator = scaledAmount * BigInt(factor) * BigInt(product.packs);
  const numerator = BigInt(product.price) * BigInt(group === '수량' ? 1_000_000 : 100_000_000);
  return { name, index, group, numerator, denominator };
}

type Rate = ReturnType<typeof productRate>;

function compare(a: Rate, b: Rate) {
  const delta = a.numerator * b.denominator - b.numerator * a.denominator;
  return delta < 0 ? -1 : delta > 0 ? 1 : 0;
}

function displayPrice({ numerator, denominator }: Rate) {
  const scale = BigInt(10000);
  const scaled = numerator * scale;
  if (scaled > 0 && scaled < denominator) return '0.0001원 미만';
  const rounded = (scaled + denominator / BigInt(2)) / denominator;
  const won = (rounded / scale).toLocaleString('ko-KR');
  const fraction = (rounded % scale).toString().padStart(4, '0').replace(/0+$/, '');
  return fraction ? `${won}.${fraction}원` : `${won}원`;
}

export function comparePrices(products: Product[]) {
  const rates = products.map(productRate);
  return (Object.keys(priceBasis) as (keyof typeof priceBasis)[]).flatMap((group) => {
    const rows = rates.filter((rate) => rate.group === group).sort(compare);
    if (!rows.length) return [];
    const tied = rows.length > 1 && compare(rows[0], rows[1]) === 0;
    const winnerLabel = tied ? '공동 최저가' : '최저가';
    return [
      {
        group,
        rows: rows.map((row) => ({
          name: row.name,
          index: row.index,
          price: displayPrice(row),
          label: rows.length === 1 ? '단독 항목' : compare(row, rows[0]) === 0 ? winnerLabel : '',
        })),
      },
    ];
  });
}
