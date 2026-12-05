const drawMascots = [
  'eko',
  'mingke',
  'amber',
  'rose',
  'cobalt',
  'turquoise',
  'antenna',
  'mint',
] as const;

export type DrawMascot = (typeof drawMascots)[number];

export function drawMascotOf(number: number): DrawMascot {
  return drawMascots[(number - 1) % drawMascots.length];
}
