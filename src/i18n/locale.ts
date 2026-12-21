export const LOCALES = ["zh-Hant", "en", "ja", "ko"] as const;

export type Locale = (typeof LOCALES)[number];

export const LOCALE_NATIVE_NAME: Record<Locale, string> = {
  "zh-Hant": "繁體中文",
  en: "English",
  ja: "日本語",
  ko: "한국어",
};

export function isLocale(value: string | null | undefined): value is Locale {
  return value === "zh-Hant" || value === "en" || value === "ja" || value === "ko";
}

/** Traditional Chinese keeps the original bilingual chrome. Other locales use their own copy. */
export function usesTraditionalChrome(locale: Locale): boolean {
  return locale === "zh-Hant";
}

/** English titles use the Latin game name alone. Other locales keep a Latin subtitle. */
export function showsLatinSubtitle(locale: Locale): boolean {
  return locale !== "en";
}

export function htmlLang(locale: Locale): string {
  return locale;
}
