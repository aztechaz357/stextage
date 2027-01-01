import type { Token } from 'marked';
import type { Choice, Game } from './game.ts';
import type { Scene } from './parse.ts';

export interface GameStateValue {
  name: string;
  value: number;
}

const COMPARISONS = {
  '<': (a: number, b: number) => a < b,
  '<=': (a: number, b: number) => a <= b,
  '==': (a: number, b: number) => a === b,
  '!=': (a: number, b: number) => a !== b,
  '>=': (a: number, b: number) => a >= b,
  '>': (a: number, b: number) => a > b,
};

export type ComparisonOperator = keyof typeof COMPARISONS;

export interface ValueCondition extends GameStateValue {
  operator: ComparisonOperator;
}

export interface ConditionalNext extends ValueCondition {
  to: string;
}

export interface ConditionWarning {
  item: string;
  reason: 'invalid' | 'undeclared' | 'missing' | 'self' | 'conflict';
}

export interface ChoiceConditionWarning {
  item: string;
  reason: 'invalid' | 'undeclared' | 'duplicate';
}

const VALUE_FORMAT = new Intl.NumberFormat('en-US');

export const conditionText = ({ name, operator, value }: ValueCondition) =>
  [name, operator, value].join(' ');

export const formattedConditionText = ({ name, operator, value }: ValueCondition) =>
  [name, operator, VALUE_FORMAT.format(value)].join(' ');

const COMPARISON_SYNTAX = /^([^=<>]+?)\s*(<=|==|!=|>=|<|>)\s*([+-]?\d+)$/;

function parseComparison(text: string): ValueCondition | undefined {
  const [, rawName, rawOperator, amount] = COMPARISON_SYNTAX.exec(text) ?? [];
  const name = rawName?.trim();
  const value = Number(amount);
  if (!name || !Number.isSafeInteger(value)) return;
  return { name, operator: rawOperator as ComparisonOperator, value: value || 0 };
}

// @trace SPEC-GAME-038
export function matchesCondition(
  condition: ValueCondition,
  values: ReadonlyMap<string, number>,
): boolean {
  const current = values.get(condition.name);
  return current !== undefined && COMPARISONS[condition.operator](current, condition.value);
}

// @trace SPEC-GAME-034
export function matchingCondition(
  conditions: readonly ConditionalNext[] | undefined,
  values: ReadonlyMap<string, number>,
): number {
  return conditions?.findIndex((condition) => matchesCondition(condition, values)) ?? -1;
}

export interface StateWarning {
  directive: 'state' | 'effect';
  item: string;
  reason: 'invalid' | 'duplicate' | 'undeclared';
}

export interface RawChoiceCondition {
  token: Token;
  choice: Choice;
  conditions: string[];
}

// @trace SPEC-GAME-029 SPEC-GAME-030
export function applyStateDirectives(
  game: Game,
  declarations: string[],
  effectsByScene: ReadonlyMap<Scene, string[]>,
  destination: (target: string) => string | undefined,
  rawChoiceConditions: readonly RawChoiceCondition[] = [],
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
  applyConditionalNext(game, declared, destination);
  applyChoiceConditions(game, declared, rawChoiceConditions);
}

// @trace SPEC-GAME-037
function applyChoiceConditions(
  game: Game,
  declared: ReadonlySet<string>,
  rawChoiceConditions: readonly RawChoiceCondition[],
): void {
  for (const { token, choice, conditions } of rawChoiceConditions) {
    if (!conditions.length) continue;
    const warnings = game.choiceConditionWarnings.get(token) ?? [];
    for (const item of conditions) {
      const parsed = parseComparison(item);
      if (!parsed) warnings.push({ item, reason: 'invalid' });
      else if (!declared.has(parsed.name)) warnings.push({ item, reason: 'undeclared' });
      else if (choice.condition) warnings.push({ item, reason: 'duplicate' });
      else choice.condition = parsed;
    }
    if (warnings.length) game.choiceConditionWarnings.set(token, warnings);
  }
}

// @trace SPEC-GAME-033
function applyConditionalNext(
  game: Game,
  declared: ReadonlySet<string>,
  destination: (target: string) => string | undefined,
): void {
  const syntax = /^([\s\S]+?)\s+(#[^\r\n]+|@retry)$/i;
  for (const [scene, node] of game.nodeByScene) {
    const conditions: ConditionalNext[] = [];
    const warnings: ConditionWarning[] = [];
    for (const item of scene.nextConditions ?? []) {
      const [, expression, target] = syntax.exec(item) ?? [];
      const parsed = expression ? parseComparison(expression.trim()) : undefined;
      const to = target?.toLowerCase() === '@retry' ? '@retry' : target && destination(target);
      if (node.choices.length || node.kind === 'ending')
        warnings.push({ item, reason: 'conflict' });
      else if (!parsed) warnings.push({ item, reason: 'invalid' });
      else if (!declared.has(parsed.name)) warnings.push({ item, reason: 'undeclared' });
      else if (!to) warnings.push({ item, reason: 'missing' });
      else if (to === node.id) warnings.push({ item, reason: 'self' });
      else conditions.push({ ...parsed, to });
    }
    if (conditions.length) node.conditionalNext = conditions;
    if (warnings.length) game.conditionWarnings.set(scene, warnings);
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
