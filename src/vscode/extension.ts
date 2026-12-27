import * as vscode from 'vscode';
import { type Messages, messagesFor, pickLanguage } from '../app/messages.ts';
import { imageIn, ROOT } from './images.ts';
import type { FromView, ToView } from './protocol.ts';

/** 入力が続く間は待ち、描き直しすぎないようにする（ミリ秒） */
const UPDATE_DELAY = 300;

// @trace SPEC-PLACE-005
const language = pickLanguage(null, null, vscode.env.language);
const messages: Messages = messagesFor(language);

/** 開いている発表。文書の URI から、その行の場面へ移る処理を引く */
const views = new Map<string, (line: number | undefined) => void>();

// @trace SPEC-PLACE-001
export function activate(context: vscode.ExtensionContext): void {
  context.subscriptions.push(
    vscode.commands.registerCommand('zoomd.open', async (target?: vscode.Uri) => {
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
    'zoomd',
    `zoomd: ${uri.path.replace(/^.*\//, '')}`,
    vscode.ViewColumn.Beside,
    { enableScripts: true, retainContextWhenHidden: true, localResourceRoots: [extension] },
  );
  panel.iconPath = vscode.Uri.joinPath(extension, 'icon.png');

  const folder = vscode.workspace.getWorkspaceFolder(uri)?.uri ?? vscode.Uri.joinPath(uri, '..');
  const path = ROOT + uri.path.slice(folder.path.replace(/\/$/, '').length + 1);
  const post = (message: ToView) => void panel.webview.postMessage(message);
  let text = document.getText();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const update = (line?: number) => {
    clearTimeout(timer);
    post({ type: 'document', path, text, language, ...(line !== undefined && { line }) });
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
    timer = setTimeout(() => update(), UPDATE_DELAY);
  });
  panel.onDidDispose(() => {
    clearTimeout(timer);
    changes.dispose();
    views.delete(uri.toString());
  });

  panel.webview.onDidReceiveMessage(async (message: FromView) => {
    if (message.type === 'ready') update(start);
    else if (message.type === 'edit') await editAt(uri, message.line);
    else if (message.type === 'shown') {
      // 開いたときのフォーカスは、届かないことがある。ほかへ移っていたら奪わない
      if (panel.active) {
        panel.reveal();
        post({ type: 'focus' });
      }
    } else if (message.type === 'export') await saveHtml(uri, message.html);
    else {
      const image = await readImage(folder, message.path);
      post({ type: 'image', id: message.id, ...(image && { image }) });
    }
  });
  panel.webview.html = pageHtml(panel.webview, extension);
}

// @trace SPEC-PLACE-008
/** 文書を開いている列があれば、新しく作らずにそこを使う */
async function editAt(uri: vscode.Uri, line: number): Promise<void> {
  const group = vscode.window.tabGroups.all.find(({ tabs }) =>
    tabs.some(
      ({ input }) =>
        input instanceof vscode.TabInputText && input.uri.toString() === uri.toString(),
    ),
  );
  const editor = await vscode.window.showTextDocument(uri, {
    viewColumn: editorOf(uri)?.viewColumn ?? group?.viewColumn ?? vscode.ViewColumn.One,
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

// @trace SPEC-PLACE-006
function pageHtml(webview: vscode.Webview, extension: vscode.Uri): string {
  const file = (name: string) => webview.asWebviewUri(vscode.Uri.joinPath(extension, name));
  const nonce = crypto.randomUUID();
  const policy = [
    "default-src 'none'",
    `script-src 'nonce-${nonce}'`,
    `style-src ${webview.cspSource} 'unsafe-inline'`,
    'img-src data: https: http:',
    "form-action 'none'",
    "base-uri 'none'",
  ].join('; ');
  return `<!doctype html>
<html lang="${language}">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${policy}">
<link rel="stylesheet" href="${file('view.css')}">
</head>
<body>
<p id="message" role="status"></p>
<script nonce="${nonce}" src="${file('view.js')}"></script>
</body>
</html>`;
}
