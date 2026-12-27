export const LANGUAGES = ['en', 'ja'] as const;
export type Language = (typeof LANGUAGES)[number];

/** 文書に出す文。出す所で言語を選ぶまで、両方を持つ。 */
export type Text = Readonly<Record<Language, string>>;

export const text = (en: string, ja: string): Text => ({ en, ja });
