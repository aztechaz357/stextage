// 保存を許さない設定のブラウザでも、覚えないだけで使えるようにする

export function load(key: string): string | null {
  try {
    return localStorage.getItem(`stextage.${key}`);
  } catch {
    return null;
  }
}

export function save(key: string, value: string): void {
  try {
    localStorage.setItem(`stextage.${key}`, value);
  } catch {}
}
