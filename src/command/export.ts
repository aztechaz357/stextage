import { writeFile } from 'node:fs/promises';
import type { ExportResult } from '../app/live.ts';
import { BrowserEnded, openHidden } from './browser.ts';
import { type Options, serve } from './server.ts';

/** 大きな文書でも足りる長さ（ミリ秒） */
const TIME_LIMIT = 120_000;

export interface ExportOptions extends Omit<Options, 'port' | 'onExport'> {
  browser: string;
  output: string;
  withInk: boolean;
  language: string;
}

// @trace SPEC-PLACE-014 SPEC-PLACE-016
/** HTML に書き出し、表示できなかったものを返す */
export async function exportFile(options: ExportOptions): Promise<string[]> {
  const { browser, output, withInk, language, ...source } = options;
  const received = Promise.withResolvers<ExportResult>();
  const server = await serve({ ...source, port: 0, onExport: received.resolve });
  try {
    const query = new URLSearchParams({ export: withInk ? 'ink' : '', lang: language });
    const hidden = await openHidden(browser, `${server.url}?${query}`);
    const timer = setTimeout(
      () => received.reject(new BrowserEnded(`${TIME_LIMIT / 1000} s`)),
      TIME_LIMIT,
    );
    try {
      const result = await Promise.race([received.promise, hidden.ended]);
      if ('error' in result) throw new Error(result.error);
      await writeFile(output, result.html);
      return result.warnings;
    } finally {
      clearTimeout(timer);
      await hidden.close();
    }
  } finally {
    server.close();
  }
}
