import type { Messages } from './messages.ts';

// @trace SPEC-POINT-033
/** 書いたものを、書き出すファイルに含めるか。やめたら undefined */
export function askInclude(messages: Messages): Promise<boolean | undefined> {
  const dialog = document.createElement('dialog');
  dialog.className = 'ask';
  const question = document.createElement('p');
  question.id = 'ask-question';
  question.textContent = messages.includeInk;
  dialog.setAttribute('aria-labelledby', question.id);
  const buttons = document.createElement('div');
  const add = (value: string, label: string) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.onclick = () => dialog.close(value);
    buttons.append(button);
  };
  add('include', messages.include);
  add('leave', messages.leaveOut);
  add('', messages.cancel);
  dialog.append(question, buttons);
  // 選んでいる間のキーで、発表を動かさない
  dialog.addEventListener('keydown', (event) => event.stopPropagation());
  document.body.append(dialog);
  dialog.showModal();
  return new Promise((resolve) => {
    dialog.addEventListener('close', () => {
      dialog.remove();
      resolve(dialog.returnValue ? dialog.returnValue === 'include' : undefined);
    });
  });
}
