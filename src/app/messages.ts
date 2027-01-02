import type { BrokenChoice } from '../core/game.ts';
import type { ChoiceConditionWarning, StateWarning } from '../core/game-state.ts';
import type { GameReviewLabels } from '../viewer/deck.ts';
export type Language = 'en' | 'ja';

const isLanguage = (value: string | null): value is Language => value === 'en' || value === 'ja';

// @trace SPEC-LANG-001
/** URL での指定、前に選んだ言語、ブラウザの表示言語の順に見て決める */
export function pickLanguage(url: string | null, saved: string | null, browser: string): Language {
  if (isLanguage(url)) return url;
  if (isLanguage(saved)) return saved;
  return /^ja\b/i.test(browser) ? 'ja' : 'en';
}

// @trace SPEC-LANG-003
const english = {
  noMarkdown: 'No Markdown file (.md) found.',
  choose: 'Choose a file to present.',
  preparing: 'Getting ready…',
  empty: 'This file has nothing to show.',
  openFailed: (reason: string) => `Could not open the file: ${reason}`,
  readFailed: 'Could not read the files.',
  imageMissing: (src: string) => `Image not found: ${src}`,
  diagramFailed: (reason: string) => `Could not draw the Mermaid diagram: ${reason}`,
  formulaFailed: (reason: string) => `Could not show the formula: ${reason}`,
  exported: (path: string) => `Exported to ${path}`,
  exportFailed: (reason: string) => `Could not export: ${reason}`,
  edit: 'Edit this scene',
  sync: 'Sync with editor',
  notes: 'Speaker notes',
  noNote: 'No notes for this scene.',
  nextScene: 'Next: ',
  lastScene: 'This is the last scene',
  previous: 'Back',
  next: 'Next',
  flow: {
    button: 'Check flow',
    title: 'Flow check',
    map: 'All paths',
    source: 'Go to source',
    sequential: 'Continue',
    choice: 'Choice',
    kinds: {
      title: 'Title',
      normal: 'Scene',
      question: 'Question',
      alert: 'Failure',
      warn: 'Trade-off',
      clear: 'Success',
      event: 'Event',
      ending: 'Ending',
    },
    via: (name: string) => `After answering ${name}`,
    fallback: 'No previous question',
    close: 'Close',
    ok: 'All scenes are reachable and no loops were found that require attention.',
    counts: (warnings: number, notes: number) => `Warnings: ${warnings} · Notes: ${notes}`,
    line: (number: number) => `Line ${number}`,
    unreachable: 'Warning · Unreachable from the start',
    trapped: 'Warning · No way to finish, even by choosing again',
    forward: 'Note · Pressing → repeats this path. Choose again to leave.',
  },
  toNormal: 'Switch to normal mode',
  toGame: 'Switch to game mode',
  gameLayout: {
    label: 'Map layout',
    options: { river: 'River', linear: 'Linear', snake: 'Snake', branch: 'Branch' },
  },
  retry: 'Choose again',
  proceed: 'Go on with this',
  anotherWay: 'Try another way',
  eventScene: 'Event',
  eventProceed: 'Continue',
  gameReview: {
    open: 'Review path',
    title: 'Play review',
    close: 'Close',
    ending: 'Reached ending',
    values: 'Value changes',
    valueName: 'Value',
    initial: 'Start',
    final: 'Final',
    change: 'Change',
    opening: 'At the start',
    finalPath: 'Path to this ending',
    retriedPath: 'Retried paths',
    noChoices: 'You reached this scene without answering a choice.',
    undone: 'Undone (not counted in final values)',
    directJump: 'Jumped from map',
    stats: {
      answers: 'Choices',
      retries: 'Retries',
      backs: 'Undone with Back',
      directs: 'Map jumps',
    },
    reasons: {
      retry: 'Choose again',
      'at-retry': '@retry',
      back: 'Back',
    },
    kinds: {
      ending: 'Ending',
      clear: 'Success',
      event: 'Event',
      warn: 'Trade-off',
      alert: 'Failure',
      normal: 'Scene',
    },
  } satisfies GameReviewLabels,
  choiceLocked: 'Unavailable',
  choiceCondition: 'Requires',
  noAvailableChoices: 'No choices are available with the current values. Go back or open the map.',
  backToPrevious: 'Go back',
  openMap: 'Open map',
  sceneUnknown: (name: string, known: string) =>
    `There is no scene kind "${name}". Use one of these: ${known}`,
  choicesBroken: (choices: BrokenChoice[]) =>
    `These links lead to no heading, so the list does not work as choices: ${choices
      .map(({ label, name, hint }) => `"${label}" (#${name}${hint ? ` → #${hint}` : ''})`)
      .join(', ')}`,
  choicesSame:
    'Every choice leads to the same scene. Write a different result for each, or <!-- same --> before the list if you mean it',
  gameState: 'Current values',
  stateWarning: ({ directive, item, reason }: StateWarning) =>
    ({
      invalid: `Invalid entry "${item}" in ${directive}. Use an integer and the operator for this directive.`,
      duplicate: `Duplicate entry "${item}" in ${directive}. The first valid entry takes priority.`,
      undeclared: `Undeclared name in effect entry "${item}". Add its initial value to state.`,
    })[reason],
  defaultRoute: 'Default',
  conditionWarning: (
    reason: 'invalid' | 'undeclared' | 'missing' | 'self' | 'conflict',
    item: string,
  ) =>
    ({
      invalid: `Invalid next-if condition “${item}”. Use a comparison operator and a safe integer.`,
      undeclared: `Undeclared state name in next-if condition “${item}”.`,
      missing: `The heading in next-if condition “${item}” was not found.`,
      self: `The destination in next-if condition “${item}” is this scene.`,
      conflict: `Choices and endings take priority over next-if condition “${item}”.`,
    })[reason],
  choiceConditionWarning: (reason: ChoiceConditionWarning['reason'], item: string) =>
    ({
      invalid: `Invalid choice condition “${item}”. Use a comparison operator and a safe integer.`,
      undeclared: `Undeclared state name in choice condition “${item}”.`,
      duplicate: `Duplicate choice condition “${item}”. The first valid condition takes priority.`,
    })[reason],
  nextWarning: {
    missing: 'The heading in next was not found. Check the link.',
    self: 'The next destination is this scene. Choose a different scene.',
    conflict: 'Choices and endings take priority over next.',
    noHistory: 'No question has been answered yet. @retry will use the default action.',
  },
  reasonMissing: 'This failure has no reason. Write below the heading why it does not work',
  smaller: 'Smaller text',
  larger: 'Larger text',
  notesBlocked: 'The browser blocked the notes window. Allow pop-ups for this page and try again.',
  inkUnreadable: (name: string) =>
    `Could not read ${name}, so the presentation opens without what was written on it.`,
  inkChanged: (name: string) =>
    `${name} was changed elsewhere or could not be read. Overwrite it with what is on the canvas now?`,
  overwrite: 'Overwrite',
  saveFailed: (reason: string) => `Could not save: ${reason}`,
  includeInk: 'Include the lines and texts you wrote on the canvas in the exported file?',
  include: 'Include',
  leaveOut: 'Leave out',
  cancel: 'Cancel',
};
export type Messages = typeof english;

const japanese: Messages = {
  noMarkdown: 'Markdown のファイル（.md）が見つかりません。',
  choose: '発表するファイルを選んでください。',
  preparing: '準備しています…',
  empty: 'このファイルには、表示する内容がありません。',
  openFailed: (reason) => `開けませんでした: ${reason}`,
  readFailed: 'ファイルを読めませんでした。',
  imageMissing: (src) => `画像が見つかりません: ${src}`,
  diagramFailed: (reason) => `Mermaid の図を描けません: ${reason}`,
  formulaFailed: (reason) => `数式を表示できません: ${reason}`,
  exported: (path) => `書き出しました: ${path}`,
  exportFailed: (reason) => `書き出せませんでした: ${reason}`,
  edit: 'この場面を直す',
  sync: '原稿と同期',
  notes: '発表者ノート',
  noNote: 'この場面のノートはありません。',
  nextScene: '次: ',
  lastScene: '最後の場面です',
  previous: '前へ',
  next: '次へ',
  flow: {
    button: 'フローを確認',
    title: 'フローの検証結果',
    map: '全経路',
    source: '原稿へ移動',
    sequential: '順送り',
    choice: '選択肢',
    kinds: {
      title: '題名',
      normal: '場面',
      question: '問い',
      alert: '失敗',
      warn: '代償',
      clear: 'クリア',
      event: 'イベント',
      ending: '結末',
    },
    via: (name) => `「${name}」から来た場合`,
    fallback: '問いの履歴なし',
    close: '閉じる',
    ok: 'すべての場面に到達でき、確認が必要な循環はありません。',
    counts: (warnings, notes) => `警告 ${warnings} 件 ・ 参考情報 ${notes} 件`,
    line: (number) => `${number} 行目`,
    unreachable: '警告　先頭から到達できません',
    trapped: '警告　選び直しても終了できません',
    forward: '参考情報　→ だけでは循環します。「選び直す」で抜けられます。',
  },
  toNormal: '通常モードに切り替える',
  toGame: 'ゲームモードに切り替える',
  gameLayout: {
    label: '地図の配置',
    options: { river: '川の流れ', linear: '横一列', snake: '蛇行', branch: '枝分かれ' },
  },
  retry: '選び直す',
  proceed: 'このまま進む',
  anotherWay: '別の道を試す',
  eventScene: 'イベント',
  eventProceed: '次へ',
  gameReview: {
    open: '振り返る',
    title: 'プレイの振り返り',
    close: '閉じる',
    ending: '到達した結末',
    values: '数値の変化',
    valueName: '項目',
    initial: '初期値',
    final: '最終値',
    change: '変化',
    opening: '開始時の変化',
    finalPath: '結末につながった道',
    retriedPath: 'やり直した道',
    noChoices: '選択肢に答えずにこの場面へ着きました。',
    undone: '取り消し済み（最終値には含めません）',
    directJump: '地図から直接移動',
    stats: {
      answers: '回答',
      retries: '再挑戦',
      backs: '← で取り消し',
      directs: '地図移動',
    },
    reasons: {
      retry: '選び直し',
      'at-retry': '@retry',
      back: '←',
    },
    kinds: {
      ending: '結末',
      clear: 'クリア',
      event: 'イベント',
      warn: '代償',
      alert: '失敗',
      normal: '場面',
    },
  },
  choiceLocked: '選択不可',
  choiceCondition: '条件',
  noAvailableChoices:
    '現在の値では選べる選択肢がありません。前の場面に戻るか、地図から移動してください。',
  backToPrevious: '前の場面へ戻る',
  openMap: '地図を開く',
  sceneUnknown: (name, known) => `場面の種類「${name}」はありません。使える種類: ${known}`,
  choicesBroken: (choices) =>
    `リンク先の見出しがないので、選択肢になりません: ${choices
      .map(({ label, name, hint }) => `「${label}」（#${name}${hint ? ` → #${hint}` : ''}）`)
      .join('、')}`,
  choicesSame:
    'どれを選んでも、同じ場面へ進みます。選んだ結果の違いを書いてください。わざとなら、一覧の前に <!-- same --> と書くと、この知らせは消えます',
  gameState: '現在値',
  stateWarning: ({ directive, item, reason }) =>
    ({
      invalid: `${directive} の「${item}」は無効です。この指定で使える演算子と整数を書いてください。`,
      duplicate: `${directive} の「${item}」は重複しています。最初の有効な項目を使います。`,
      undeclared: `effect の「${item}」には未宣言の名前があります。初期値を state に書いてください。`,
    })[reason],
  defaultRoute: '既定',
  conditionWarning: (
    reason: 'invalid' | 'undeclared' | 'missing' | 'self' | 'conflict',
    item: string,
  ) =>
    ({
      invalid: `next-if の条件「${item}」が不正です。比較演算子と安全な整数を使ってください。`,
      undeclared: `next-if の条件「${item}」に未宣言の名前があります。`,
      missing: `next-if の条件「${item}」の行き先が見つかりません。`,
      self: `next-if の条件「${item}」の行き先がこの場面です。`,
      conflict: `next-if の条件「${item}」よりも選択肢、結末の動きが優先されます。`,
    })[reason],
  choiceConditionWarning: (reason, item) =>
    ({
      invalid: `選択肢の条件「${item}」が不正です。比較演算子と安全な整数を使ってください。`,
      undeclared: `選択肢の条件「${item}」に未宣言の名前があります。`,
      duplicate: `選択肢の条件「${item}」が重複しています。最初の有効な条件を使います。`,
    })[reason],
  nextWarning: {
    missing: 'next の行き先が見つかりません。見出しへのリンクを確認してください。',
    self: 'next の行き先がこの場面です。別の場面を指定してください。',
    conflict: 'next よりも選択肢、結末の動きが優先されます。',
    noHistory: 'まだ選択した問いがないため、@retry は通常の進み方に従います。',
  },
  reasonMissing: '失敗の理由がありません。なぜうまくいかないのかを、見出しの下に書いてください',
  smaller: '文字を小さく',
  larger: '文字を大きく',
  notesBlocked:
    'ブラウザが、ノートの窓を開くのを止めました。このページのポップアップを許可して、もう一度開いてください。',
  inkUnreadable: (name) => `${name} を読めないため、書き込みなしで開きました。`,
  inkChanged: (name) =>
    `${name} は、ほかで変わったか、読めなかったファイルです。いま面の上にある書き込みで、上書きしますか？`,
  overwrite: '上書きする',
  saveFailed: (reason) => `保存できませんでした: ${reason}`,
  includeInk: '書き出すファイルに、面の上に書いた線と文字を含めますか？',
  include: '含める',
  leaveOut: '含めない',
  cancel: 'やめる',
};

export const messagesFor = (language: Language): Messages =>
  language === 'ja' ? japanese : english;

// @trace SPEC-LANG-003 SPEC-PRIVACY-003
/** index.html の data-text の日本語。英語は index.html にそのまま書く */
export const japanesePage: Record<string, string> = {
  intro:
    'Markdown を、1 枚の広い面を移動しながら見せる発表にします。ファイルかフォルダを、ここにドロップしてください。',
  openFile: 'ファイルを開く',
  openFolder: 'フォルダを開く（画像があるとき）',
  openDemo: '見本を見る',
  samplesTitle: '選んで進む見本で遊ぶ',
  sampleGame: '行列を消せ！',
  sampleGameAbout: '店長になって行列をなくす、応用の見本',
  sampleNext: '行き先を決める',
  sampleNextAbout: '分かれた道が、あとで合流する短い話',
  sampleGameState: '予算が変わる',
  sampleGameStateAbout: '選ぶたびに、予算と顧客満足度が動く',
  sampleFiveQuestions: '5 問の練習',
  sampleFiveQuestionsAbout: '問いが続く長い話と、地図の並び方を見る',
  playSample: '遊ぶ',
  readSource: '原稿を読む',
  privacyTitle: 'ファイルは、外へ送りません',
  privacy:
    '読み込みから書き出しまで、このブラウザの中だけで行います。文書が Web 上の画像を使っているときだけ、その画像を元のサイトから読み込みます。',
  keys: '→ / スペース: 次へ　← : 前へ　O / Esc: 全体を表示　ドラッグ / ホイール / + −: 自由に見る　S: 話している所を強調　D: 図のブロックを強調　L: レーザーポインター　W: ペン　T: 文字（C: 色）　P: 発表者ノート　F: 全画面',
  overview: '全体',
  spotlight: '強調',
  diagramSpotlight: '図の強調',
  laser: 'レーザー',
  pen: 'ペン',
  notes: 'ノート',
  fullscreen: '全画面',
  export: 'HTML に書き出す',
  close: '閉じる',
  controls: '発表の操作',
  language: '言語',
  documents: '文書',
};

/** 英語で書いてあるページを、選んだ言語にする */
export function translatePage(language: Language): void {
  if (language !== 'ja') return;
  document.documentElement.lang = 'ja';
  for (const el of document.querySelectorAll<HTMLElement>('[data-text]'))
    el.textContent = japanesePage[el.dataset.text ?? ''] ?? el.textContent;
  for (const el of document.querySelectorAll<HTMLElement>('[data-label]'))
    el.ariaLabel = japanesePage[el.dataset.label ?? ''] ?? el.ariaLabel;
}
