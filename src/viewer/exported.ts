import type { RenderedDeck } from './deck.ts';
import { startPlayer } from './player.ts';

// 書き出した HTML の中で動く入口
const data = document.getElementById('deck')?.textContent;
if (data) void startPlayer(document.body, JSON.parse(data) as RenderedDeck);
