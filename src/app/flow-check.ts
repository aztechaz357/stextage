import { checkFlow } from '../core/check-flow.ts';
import type { Game } from '../core/game.ts';
import type { Messages } from './messages.ts';

// @trace SPEC-GAME-021
/** 操作欄はブラウザと VS Code で共有し、配布する HTML には含めない。 */
export function setFlowCheck(game: Game | undefined, messages: Messages) {
  const previous = document.querySelector<HTMLDialogElement>('#flow-results');
  const reopen = previous?.open;
  previous?.remove();
  document.getElementById('check-flow')?.remove();
  if (!game) return;
  const labels = messages.flow;
  const button = document.createElement('button');
  button.id = 'check-flow';
  button.type = 'button';
  button.textContent = labels.button;
  button.setAttribute('aria-haspopup', 'dialog');
  document.getElementById('export')?.before(button);
  const show = () => {
    const results = checkFlow(game);
    const notes = results.filter((entry) => entry.kind === 'forward').length;
    const dialog = document.createElement('dialog');
    dialog.id = 'flow-results';
    dialog.className = 'ask';
    dialog.setAttribute('aria-labelledby', 'flow-title');
    const title = document.createElement('h2');
    // 長い一覧で末尾の「閉じる」へスクロールしないようにする。
    title.tabIndex = -1;
    title.autofocus = true;
    title.id = 'flow-title';
    title.textContent = labels.title;
    const summary = document.createElement('p');
    summary.textContent = results.length ? labels.counts(results.length - notes, notes) : labels.ok;
    dialog.append(title, summary);
    if (results.length) {
      const list = document.createElement('ul');
      for (const { kind, path } of results) {
        const item = document.createElement('li');
        item.dataset.kind = kind;
        const reason = document.createElement('strong');
        reason.textContent = labels[kind];
        const route = document.createElement('span');
        for (const { line, title } of path) {
          if (route.childElementCount) route.append(' → ');
          const step = document.createElement('span');
          step.textContent = [labels.line(line), title].filter(Boolean).join(' ');
          route.append(step);
        }
        item.append(reason, route);
        list.append(item);
      }
      dialog.append(list);
    }
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = labels.close;
    close.onclick = () => dialog.close();
    dialog.append(close);
    dialog.onkeydown = (event) => event.stopPropagation();
    dialog.onclose = () => dialog.remove();
    document.body.append(dialog);
    dialog.showModal();
  };
  button.onclick = show;
  // VS Code で編集中に原稿が差し替わった場合も最新の結果を表示する。
  if (reopen && document.querySelector('.viewport[data-game]')) show();
}
