export interface Place {
  index: number;
  title: string;
}

// @trace SPEC-PLACE-002
/** 文書を直した後の、同じ場面の順番。題名で探し、なければ同じ順番にする */
export function findPlace(titles: string[], { index, title }: Place): number {
  const distance = (i: number) => Math.abs(i - index);
  const [nearest] = titles
    .flatMap((t, i) => (t === title ? [i] : []))
    .sort((a, b) => distance(a) - distance(b));
  return nearest ?? Math.max(0, Math.min(index, titles.length - 1));
}
