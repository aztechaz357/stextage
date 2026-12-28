import type { Mode } from '../viewer/player.ts';

const find = (id: string) => document.getElementById(id) as HTMLButtonElement;

export function onClick(id: string, action: () => void): void {
  const button = find(id);
  button.onclick = () => {
    // 続けてスペースキーを押したときに、次の場面へ進めるようにする
    button.blur();
    action();
  };
}

// @trace SPEC-MOVE-014
/** 使っている機能のボタンを、押し込んだ見た目にする */
export function setPressed(id: Mode | 'notes' | 'sync' | 'fullscreen', on: boolean): void {
  find(id).ariaPressed = String(on);
}
addEventListener('fullscreenchange', () =>
  setPressed('fullscreen', document.fullscreenElement !== null),
);

/** 発表の邪魔にならないよう、マウスが止まったら操作の欄を隠す */
let idle: ReturnType<typeof setTimeout> | undefined;
// @trace SPEC-MOVE-013
export function wakeToolbar(): void {
  document.body.classList.remove('idle');
  clearTimeout(idle);
  idle = setTimeout(() => document.body.classList.add('idle'), 2500);
}
addEventListener('mousemove', (event) => {
  // レーザーポインターで指している間と、ペンで書いている間は、上の端へ行ったときだけ出す
  const pointing = document.querySelector('[data-laser], [data-pen]') && event.clientY > 80;
  if (pointing) document.body.classList.add('idle');
  else wakeToolbar();
});
