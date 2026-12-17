import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Contraste WCAG 2.x medido sobre los tokens reales de src/styles.css.
 * Política de la cátedra: texto normal ≥ 4,5:1 (AA), con modo oscuro por defecto.
 */
const css = readFileSync(resolve(process.cwd(), 'src/styles.css'), 'utf8');

function tokens(selectorStart: string): Record<string, string> {
  const start = css.indexOf(selectorStart);
  const block = css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start));
  return Object.fromEntries([...block.matchAll(/--(coro-[\w-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1], m[2]]));
}

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

// [texto, fondo, dónde se usa]
const PAIRS: Array<[string, string, string]> = [
  ['coro-ink', 'coro-bg', 'texto general'],
  ['coro-ink', 'coro-surface', 'texto en tarjetas'],
  ['coro-muted', 'coro-surface', 'texto secundario en tarjetas'],
  ['coro-muted', 'coro-bg', 'texto secundario'],
  ['coro-on-accent', 'coro-green', 'botón primario'],
  ['coro-on-accent', 'coro-teal', 'botón secundario al pasar el cursor'],
  ['coro-on-accent', 'coro-red', 'franja de emergencia'],
  ['coro-on-accent', 'coro-red-hover', 'alerta en vivo'],
  ['coro-blue', 'coro-surface', 'enlaces y fuentes'],
  ['coro-success', 'coro-surface', 'estado disponible'],
  ['coro-teal', 'coro-bg', 'títulos pequeños (eyebrow)'],
  ['coro-amber-ink', 'coro-surface', 'avisos'],
];

describe.each([
  ['oscuro (por defecto)', ':root,'],
  ['claro', '[data-theme="light"]'],
])('contraste AA del modo %s', (_name, selector) => {
  const t = tokens(selector);
  it.each(PAIRS)('%s sobre %s (%s) ≥ 4,5:1', (fg, bg) => {
    expect(t[fg], `falta --${fg}`).toBeTruthy();
    expect(t[bg], `falta --${bg}`).toBeTruthy();
    expect(contrast(t[fg], t[bg])).toBeGreaterThanOrEqual(4.5);
  });
});

it('la paleta oficial de la cátedra es la del modo oscuro', () => {
  const dark = tokens(':root,');
  expect(dark['coro-bg']).toBe('#0b0f14');
  expect(dark['coro-surface']).toBe('#161d26');
  expect(dark['coro-ink']).toBe('#e8eef5');
  expect(dark['coro-green']).toBe('#2f81f7');
  expect(dark['coro-red']).toBe('#f85149');
});
