import * as vscode from 'vscode';
import { type Messages, messagesFor, pickLanguage } from '../app/messages.ts';
import type { Lines } from '../core/diagram-lines.ts';
import { imageIn, ROOT } from '../core/images.ts';
import { inkPath } from '../core/paths.ts';
import { parseInk } from '../core/saved.ts';
import type { Position } from '../viewer/player.ts';
import type { FromNotes, FromView, ToNotes, ToView } from './protocol.ts';

/** 入力が続く間は待ち、描き直しすぎないようにする（ミリ秒） */
const UPDATE_DELAY = 300;
/** 画面が前に出るのを待つ、いちばん長い時間（ミリ秒） */
const FRONT_TIMEOUT = 5000;
/** 話している所を示す線と、スクロールバーの目印の色 */
const SYNC_COLOR = '#e8792b';

// @trace SPEC-PLACE-005
const language = pickLanguage(null, null, vscode.env.language);
const messages: Messages = messagesFor(language);

/** 開いている発表。文書の URI から、その行の場面へ移る処理を引く */
const views = new Map<string, (line: number | undefined) => void>();

// @trace SPEC-PLACE-001
export function activate(context: vscode.ExtensionContext): void {
  context.subscriptions.push(
    vscode.commands.registerCommand('stextage.open', async (target?: vscode.Uri) => {
      const uri = target ?? vscode.window.activeTextEditor?.document.uri;
      if (!uri) {
        void vscode.window.showInformationMessage(messages.noMarkdown);
        return;
      }
      const line = editorOf(uri)?.selection.active.line;
      const show = views.get(uri.toString());
      if (show) show(line);
      else open(await vscode.workspace.openTextDocument(uri), line, context.extensionUri);
    }),
  );
}

/** その文書のエディタ。同じ文書をいくつも開いていれば、使っているほう */
function editorOf(uri: vscode.Uri): vscode.TextEditor | undefined {
  const { activeTextEditor, visibleTextEditors } = vscode.window;
  return [activeTextEditor, ...visibleTextEditors].find(
    (editor) => editor?.document.uri.toString() === uri.toString(),
  );
}

function open(
  document: vscode.TextDocument,
  start: number | undefined,
  extension: vscode.Uri,
): void {
  const { uri } = document;
  const panel = vscode.window.createWebviewPanel(
    'stextage',
    `Stextage: ${nameOf(uri)}`,
    vscode.ViewColumn.Beside,
    { enableScripts: true, retainContextWhenHidden: true, localResourceRoots: [extension] },
  );
  panel.iconPath = vscode.Uri.joinPath(extension, 'icon.png');

  const folder = vscode.workspace.getWorkspaceFolder(uri)?.uri ?? vscode.Uri.joinPath(uri, '..');
  const path = ROOT + uri.path.slice(folder.path.replace(/\/$/, '').length + 1);
  const post = (message: ToView) => void panel.webview.postMessage(message);
  let text = document.getText();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const ink = inkFor(uri);
  /** 書いたものを渡すまでは、先に文書だけを出さない */
  let ready = false;
  const update = (line?: number, saved?: string) => {
    clearTimeout(timer);
    post({
      type: 'document',
      path,
      text,
      language,
      ...(line !== undefined && { line }),
      ...(saved !== undefined && { ink: saved }),
    });
  };
  // @trace SPEC-PLACE-007
  views.set(uri.toString(), (line) => {
    panel.reveal();
    if (line !== undefined) update(line);
  });

  // @trace SPEC-PLACE-002
  const changes = vscode.workspace.onDidChangeTextDocument((event) => {
    if (event.document.uri.toString() !== uri.toString() || !event.contentChanges.length) return;
    text = event.document.getText();
    clearTimeout(timer);
    if (ready) timer = setTimeout(() => update(), UPDATE_DELAY);
  });
  const notes = notesFor(uri, extension, post);
  const sync = syncFor(uri, panel, post);
  panel.onDidDispose(() => {
    notes.close();
    sync.close();
    clearTimeout(timer);
    changes.dispose();
    views.delete(uri.toString());
  });

  panel.webview.onDidReceiveMessage(async (message: FromView) => {
    if (message.type === 'ready') {
      const saved = await ink.read();
      ready = true;
      update(start, saved);
    } else if (message.type === 'save') post({ type: 'saved', done: await ink.save(message.ink) });
    else if (message.type === 'edit') await editAt(uri, message.line);
    else if (message.type === 'notes') notes.toggle();
    else if (message.type === 'sync') await sync.toggle();
    else if (message.type === 'position') {
      notes.show(message.position);
      sync.show(message.position.lines);
    } else if (message.type === 'shown') {
      // 開いたときのフォーカスは、届かないことがある。ほかへ移っていたら奪わない。
      // 移ったという知らせは遅れて届くので、届いているときは何もしない
      if (panel.active && !message.focused) {
        panel.reveal();
        post({ type: 'focus' });
      }
    } else if (message.type === 'export') await saveHtml(uri, message.html);
    else {
      const image = await readImage(folder, message.path);
      post({ type: 'image', id: message.id, ...(image && { image }) });
    }
  });
  panel.webview.html = pageHtml(panel.webview, extension, 'view');
}

// @trace SPEC-PLACE-017 SPEC-PLACE-019
/** 発表で話している所を書いた行を、エディタで目立たせる */
function syncFor(uri: vscode.Uri, panel: vscode.WebviewPanel, post: (message: ToView) => void) {
  const decoration = vscode.window.createTextEditorDecorationType({
    isWholeLine: true,
    // テーマの色には、選択などと見分けにくいものがあるので、決めた色にする
    backgroundColor: 'rgb(234 92 0 / 33%)',
    borderWidth: '0 0 0 3px',
    borderStyle: 'solid',
    borderColor: SYNC_COLOR,
    overviewRulerColor: SYNC_COLOR,
    overviewRulerLane: vscode.OverviewRulerLane.Full,
  });
  let on = false;
  let lines: Lines | undefined;
  const isSource = (editor: vscode.TextEditor | undefined) =>
    editor?.document.uri.toString() === uri.toString();

  function apply(): void {
    const range = on && lines && new vscode.Range(lines.first, 0, lines.last, 0);
    for (const editor of vscode.window.visibleTextEditors.filter(isSource))
      editor.setDecorations(decoration, range ? [editor.document.validateRange(range)] : []);
    // 書いている間は、書いている所から動かさない
    if (range && !isSource(vscode.window.activeTextEditor))
      editorOf(uri)?.revealRange(range, vscode.TextEditorRevealType.InCenterIfOutsideViewport);
  }

  const changes = [
    vscode.window.onDidChangeVisibleTextEditors(apply),
    vscode.window.onDidChangeActiveTextEditor(apply),
  ];
  return {
    async toggle(): Promise<void> {
      on = !on;
      post({ type: 'sync', on });
      if (on && !editorOf(uri)) {
        // 発表を隠さない列に出す
        const free =
          panel.viewColumn === vscode.ViewColumn.One
            ? vscode.ViewColumn.Beside
            : vscode.ViewColumn.One;
        const viewColumn = columnOf(uri) ?? free;
        await vscode.window.showTextDocument(uri, { viewColumn, preserveFocus: true });
      }
      apply();
    },
    show(next: Lines | undefined): void {
      lines = next;
      apply();
    },
    close(): void {
      decoration.dispose();
      for (const change of changes) change.dispose();
    },
  };
}

// @trace SPEC-PLACE-009
/** 1 つの発表の、ノートの画面。操作は post で発表に伝える */
function notesFor(uri: vscode.Uri, extension: vscode.Uri, post: (message: ToView) => void) {
  let panel: vscode.WebviewPanel | undefined;
  let position: Position | undefined;
  let start = 0;
  const send = (message: ToNotes) => void panel?.webview.postMessage(message);
  const update = () => {
    if (position) send({ type: 'position', position, start, language });
  };

  function open(): void {
    const opened = vscode.window.createWebviewPanel(
      'stextage.notes',
      `${messages.notes}: ${nameOf(uri)}`,
      // 別の窓に移すまでの間、発表を隠さない
      columnOf(uri) ?? vscode.ViewColumn.Beside,
      { enableScripts: true, retainContextWhenHidden: true, localResourceRoots: [extension] },
    );
    panel = opened;
    start = Date.now();
    let moved = false;
    opened.iconPath = vscode.Uri.joinPath(extension, 'icon.png');
    opened.onDidDispose(() => {
      panel = undefined;
      post({ type: 'notes', open: false });
    });
    opened.webview.onDidReceiveMessage(async (message: FromNotes) => {
      if (message.type !== 'ready') {
        post(message);
        return;
      }
      // 別の窓に移すと画面は読み込み直され、もう一度 ready が届く
      if (!moved) {
        moved = true;
        // 移すのは、前に出ている画面。ほかを移さないよう、前に出たことを確かめる
        if (await bringToFront(opened))
          await vscode.commands.executeCommand('workbench.action.moveEditorToNewWindow');
      }
      update();
      if (opened.active) send({ type: 'focus' });
    });
    opened.webview.html = pageHtml(opened.webview, extension, 'notes');
    post({ type: 'notes', open: true });
  }

  return {
    toggle: () => (panel ? panel.dispose() : open()),
    show(next: Position) {
      position = next;
      update();
    },
    close: () => panel?.dispose(),
  };
}

/** 画面を前に出す。前に出たという知らせは、作った後や画面の用意ができた後に、遅れて届くことがある */
async function bringToFront(panel: vscode.WebviewPanel): Promise<boolean> {
  if (panel.active) return true;
  let changes: vscode.Disposable | undefined;
  const front = new Promise<void>((resolve) => {
    changes = panel.onDidChangeViewState(() => {
      if (panel.active) resolve();
    });
    setTimeout(resolve, FRONT_TIMEOUT);
  });
  panel.reveal();
  await front;
  changes?.dispose();
  return panel.active;
}

/** 文書の隣に残す、面の上に書いたもの */
function inkFor(source: vscode.Uri) {
  const file = source.with({ path: inkPath(source.path) });
  /** 読めたか、保存したときの中身。ほかで変わったかを見分けるのに使う */
  let known: string | undefined;

  async function current(): Promise<string | undefined> {
    try {
      return new TextDecoder().decode(await vscode.workspace.fs.readFile(file));
    } catch (error) {
      // 保存したことがなければ、ファイルはない
      if (error instanceof vscode.FileSystemError && error.code === 'FileNotFound') return;
      throw error;
    }
  }

  return {
    // @trace SPEC-POINT-031
    async read(): Promise<string | undefined> {
      // 保存していない新しい文書には、隣がない
      if (source.scheme === 'untitled') return;
      try {
        const text = await current();
        if (text !== undefined) parseInk(text);
        known = text;
        return text;
      } catch {
        void vscode.window.showWarningMessage(messages.inkUnreadable(nameOf(file)));
        return;
      }
    },
    // @trace SPEC-POINT-030 SPEC-POINT-032
    async save(text: string): Promise<boolean> {
      try {
        const now = await current();
        if (now !== undefined && now !== known) {
          const answer = await vscode.window.showWarningMessage(
            messages.inkChanged(nameOf(file)),
            { modal: true },
            messages.overwrite,
          );
          if (answer !== messages.overwrite) return false;
        }
        await vscode.workspace.fs.writeFile(file, new TextEncoder().encode(text));
        known = text;
        return true;
      } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        void vscode.window.showErrorMessage(messages.saveFailed(reason));
        return false;
      }
    },
  };
}

const nameOf = (uri: vscode.Uri) => uri.path.replace(/^.*\//, '');

/** 文書を開いている列 */
function columnOf(uri: vscode.Uri): vscode.ViewColumn | undefined {
  const group = vscode.window.tabGroups.all.find(({ tabs }) =>
    tabs.some(
      ({ input }) =>
        input instanceof vscode.TabInputText && input.uri.toString() === uri.toString(),
    ),
  );
  return editorOf(uri)?.viewColumn ?? group?.viewColumn;
}

// @trace SPEC-PLACE-008
/** 文書を開いている列があれば、新しく作らずにそこを使う */
async function editAt(uri: vscode.Uri, line: number): Promise<void> {
  const editor = await vscode.window.showTextDocument(uri, {
    viewColumn: columnOf(uri) ?? vscode.ViewColumn.One,
    selection: new vscode.Range(line, 0, line, 0),
  });
  editor.revealRange(editor.selection, vscode.TextEditorRevealType.InCenterIfOutsideViewport);
}

// @trace SPEC-PLACE-003
async function readImage(folder: vscode.Uri, path: string) {
  const image = imageIn(path);
  if (!image) return;
  try {
    const bytes = await vscode.workspace.fs.readFile(vscode.Uri.joinPath(folder, image.path));
    return { data: new Uint8Array(bytes), type: image.type };
  } catch {
    // ないファイルは、画面のほうで知らせる
    return;
  }
}

// @trace SPEC-PLACE-004
async function saveHtml(source: vscode.Uri, html: string): Promise<void> {
  const suggested = source.with({ path: `${source.path.replace(/\.\w+$/, '')}.html` });
  const target = await vscode.window.showSaveDialog({
    defaultUri: suggested,
    filters: { HTML: ['html'] },
  });
  if (!target) return;
  try {
    await vscode.workspace.fs.writeFile(target, new TextEncoder().encode(html));
    void vscode.window.showInformationMessage(messages.exported(target.fsPath));
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    void vscode.window.showErrorMessage(messages.exportFailed(reason));
  }
}

// @trace SPEC-PLACE-006 SPEC-PLACE-020
function pageHtml(webview: vscode.Webview, extension: vscode.Uri, name: 'view' | 'notes'): string {
  const file = (type: string) =>
    webview.asWebviewUri(vscode.Uri.joinPath(extension, `${name}.${type}`));
  const nonce = crypto.randomUUID();
  const policy = [
    "default-src 'none'",
    `script-src 'nonce-${nonce}'`,
    `style-src ${webview.cspSource} 'unsafe-inline'`,
    'img-src data: https: http:',
    'font-src data:',
    "form-action 'none'",
    "base-uri 'none'",
  ].join('; ');
  return `<!doctype html>
<html lang="${language}">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${policy}">
${name === 'view' ? `<link rel="stylesheet" href="${file('css')}">` : ''}
</head>
<body>
<p id="message" role="status"></p>
<script nonce="${nonce}" src="${file('js')}"></script>
</body>
</html>`;
}
