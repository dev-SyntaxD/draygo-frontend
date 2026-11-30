'use client';

// The dashboard translates through its own i18n layer; the website is English only, so these
// keep the same API (`<T>text</T>`, `t(text, { n })`) and just fill in the `{name}` placeholders.
type Vars = Record<string, string | number>;

function interpolate(text: string, vars?: Vars): string {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (m, name: string) => (name in vars ? String(vars[name]) : m));
}

const t = (text: string, vars?: Vars) => interpolate(text, vars);

export function useI18n() {
  return { locale: 'en' as const, t };
}

export function T({ children }: { children: string }) {
  return <>{children}</>;
}
