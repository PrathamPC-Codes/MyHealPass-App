import type {ReactNode} from 'react';

/*
 * The root layout exists only to satisfy Next.js, which requires one above the
 * locale segment. Everything real — <html>, the fonts, the header — lives in
 * app/[locale]/layout.tsx, where the locale is known and can be put on the
 * <html lang> attribute. A screen reader needs that attribute to pronounce
 * Devanagari correctly, so it cannot be set here where the language is not yet
 * known.
 */
export default function RootLayout({children}: {children: ReactNode}) {
  return children;
}
