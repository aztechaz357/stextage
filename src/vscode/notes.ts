import { messagesFor } from '../app/messages.ts';
import { drawNotes } from '../app/notes.ts';
import type { Position } from '../viewer/player.ts';
import type { FromNotes, ToNotes } from './protocol.ts';

declare function acquireVsCodeApi(): { postMessage(message: FromNotes): void };

const vscode = acquireVsCodeApi();
let show: ((position: Position) => void) | undefined;

// @trace SPEC-PLACE-009
addEventListener('message', ({ data }: MessageEvent<ToNotes>) => {
  if (data.type === 'focus') {
    focus();
    return;
  }
  const { language, start, position } = data;
  show ??= drawNotes(window, messagesFor(language), language, start, {
    move: (direction) => vscode.postMessage({ type: 'move', direction }),
    press(init) {
      // VS Code のショートカットと、Tab での移動は、そのまま使えるようにする
      if (init.ctrlKey || init.metaKey || init.altKey || init.key === 'Tab') return true;
      vscode.postMessage({ type: 'press', init });
      return false;
    },
    onClose() {},
  });
  show(position);
});
vscode.postMessage({ type: 'ready' });
