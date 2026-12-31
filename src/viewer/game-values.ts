export type GameValues = ReadonlyMap<string, number>;

// @trace SPEC-GAME-031
export function applyEffects(
  before: GameValues,
  effects: readonly { name: string; value: number }[] | undefined,
): GameValues {
  if (!effects?.length) return before;
  const after = new Map(before);
  for (const { name, value } of effects) {
    const current = after.get(name);
    if (current === undefined) continue;
    const next = current + value;
    if (Number.isSafeInteger(next)) after.set(name, next);
  }
  return after;
}
