import type { Game } from './game.ts';
import type { Scene } from './parse.ts';

export interface GameStateValue {
  name: string;
  value: number;
}

export interface StateWarning {
  directive: 'state' | 'effect';
  item: string;
  reason: 'invalid' | 'duplicate' | 'undeclared';
}

// @trace SPEC-GAME-029 SPEC-GAME-030
export function applyStateDirectives(
  game: Game,
  declarations: string[],
  effectsByScene: ReadonlyMap<Scene, string[]>,
): void {
  const [first] = game.nodeByScene;
  if (!first) return;
  const [scene, node] = first;
  const initial = readValues(declarations, scene, game.stateWarnings);
  if (initial.length) node.initialState = initial;

  const declared = new Set(initial.map(({ name }) => name));
  for (const [scene, directives] of effectsByScene) {
    const node = game.nodeByScene.get(scene);
    if (!node) continue;
    const effects = readValues(directives, scene, game.stateWarnings, declared);
    if (effects.length) node.effects = effects;
  }
}

function readValues(
  directives: string[],
  scene: Scene,
  warningsByScene: Map<Scene, StateWarning[]>,
  declared?: ReadonlySet<string>,
): GameStateValue[] {
  const directive = declared ? 'effect' : 'state';
  const syntax = /^([^=<>]+?)\s*([+-]?)=\s*([+-]?\d+)$/;
  const names = new Set<string>();
  const values: GameStateValue[] = [];
  const warnings = warningsByScene.get(scene) ?? [];

  for (const raw of directives.flatMap((text) => text.split(','))) {
    const item = raw.trim();
    const [, rawName, operator, amount] = syntax.exec(item) ?? [];
    const name = rawName?.trim();
    const value = Number(amount) * (operator === '-' ? -1 : 1);
    if (!name || Boolean(operator) !== Boolean(declared) || !Number.isSafeInteger(value))
      warnings.push({ directive, item, reason: 'invalid' });
    else if (declared && !declared.has(name))
      warnings.push({ directive, item, reason: 'undeclared' });
    else if (names.has(name)) warnings.push({ directive, item, reason: 'duplicate' });
    else {
      names.add(name);
      values.push({ name, value: value || 0 });
    }
  }
  if (warnings.length) warningsByScene.set(scene, warnings);
  return values;
}
