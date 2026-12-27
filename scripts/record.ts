import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import type { Page } from '@playwright/test';

const FPS = 20;

/** perform の間の画面を、GIF にする。ffmpeg が要る */
export async function recordGif(
  page: Page,
  target: string,
  perform: () => Promise<void>,
): Promise<void> {
  const frames = mkdtempSync(join(tmpdir(), 'stextage-demo-'));
  try {
    const client = await page.context().newCDPSession(page);
    const times: number[] = [];
    client.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
      writeFileSync(join(frames, `${times.length}.png`), data, 'base64');
      times.push(metadata.timestamp ?? 0);
      void client.send('Page.screencastFrameAck', { sessionId });
    });
    await client.send('Page.startScreencast', { format: 'png' });
    await perform();
    await client.send('Page.stopScreencast');
    const end = Date.now() / 1000;

    // 画面が変わったときだけ届くので、次が届くまでの時間だけ、同じ絵を見せる
    const list = times.map((t, i) => {
      const duration = Math.max(0.001, (times[i + 1] ?? end) - t);
      return `file '${i}.png'\nduration ${duration.toFixed(4)}`;
    });
    writeFileSync(join(frames, 'list.txt'), `${list.join('\n')}\nfile '${times.length - 1}.png'\n`);
    const filter = `fps=${FPS},split[a][b];[a]palettegen=max_colors=96:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle`;
    execFileSync('ffmpeg', [
      ...['-y', '-loglevel', 'error', '-f', 'concat', '-i', join(frames, 'list.txt')],
      ...['-vf', filter, target],
    ]);
    const seconds = end - (times[0] ?? end);
    console.log(
      `${basename(target)}: ${seconds.toFixed(1)} 秒、${times.length} 枚、${(statSync(target).size / 1e6).toFixed(2)} MB`,
    );
  } finally {
    rmSync(frames, { recursive: true });
  }
}
