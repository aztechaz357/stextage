import type { Game } from '../core/game.ts';
import type { RenderedDeck } from '../viewer/deck.ts';
import { showMap } from './author-map.ts';
import type { Messages } from './messages.ts';

// @trace SPEC-GAME-021
/** 操作欄はブラウザと VS Code で共有し、配布する HTML には含めない。 */
export function setFlowCheck(
  game: Game | undefined,
  messages: Messages,
  deck?: RenderedDeck,
  edit?: (line: number) => void,
) {
  const previous = document.querySelector<HTMLDialogElement>('#flow-results');
  const reopen = previous?.open;
  previous?.remove();
  document.getElementById('check-flow')?.remove();
  if (!game || !deck) return;
  const labels = messages.flow;
  const button = document.createElement('button');
  button.id = 'check-flow';
  button.type = 'button';
  button.textContent = labels.button;
  button.setAttribute('aria-haspopup', 'dialog');
  document.getElementById('export')?.before(button);
  const show = () => {
    const dialog = document.createElement('dialog');
    dialog.id = 'flow-results';
    dialog.setAttribute('aria-labelledby', 'flow-title');
    dialog.onkeydown = (event) => event.stopPropagation();
    dialog.onclose = () => dialog.remove();
    document.body.append(dialog);
    showMap(dialog, game, deck, messages, edit);
  };
  button.onclick = show;
  // VS Code で編集中に原稿が差し替わった場合も最新の結果を表示する。
  if (reopen && document.querySelector('.viewport[data-game]')) show();
}
