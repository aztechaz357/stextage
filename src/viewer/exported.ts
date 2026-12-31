import type { RenderedDeck } from './deck.ts';
import { startPlayer } from './player.ts';

/** 案内を出しておく時間。最後の 1 割で、薄くして消す */
const GUIDE_MS = 8000;

// @trace SPEC-EXPORT-004
/** 渡された人はキー操作を知らないので、開いた直後だけ操作を案内する */
function showGuide(): void {
  const japanese = /^ja\b/i.test(navigator.language);
  const touch = matchMedia('(pointer: coarse)').matches;
  const guide = document.createElement('p');
  guide.className = 'guide';
  guide.lang = japanese ? 'ja' : 'en';
  if (touch) guide.textContent = japanese ? '左右に払う: 次へ / 前へ' : 'Swipe: next / previous';
  else
    guide.textContent = japanese
      ? '→ / ←: 次へ / 前へ　O: 全体　S: 強調　D: 図の強調　L: レーザー　W: ペン　T: 文字　F: 全画面'
      : '→ / ←: next / previous · O: overview · S: spotlight · D: diagram spotlight · L: laser · W: pen · T: text · F: full screen';
  (document.querySelector('.game-stage > .viewport') ?? document.body).append(guide);
  guide.animate({ opacity: [1, 1, 0], offset: [0, 0.9, 1] }, GUIDE_MS).onfinish = () =>
    guide.remove();
}

// 書き出した HTML の中で動く入口
const data = document.getElementById('deck')?.textContent;
if (data) void startPlayer(document.body, JSON.parse(data) as RenderedDeck).then(showGuide);
