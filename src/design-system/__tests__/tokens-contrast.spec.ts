import { describe, expect, it } from 'vitest'
import { contrastRatio, parseBlock, readRelative } from './tokenTestUtils'

const base = import.meta.url
const v2Css = readRelative(base, '../tokens-v2.css')
const contrastCss = readRelative(base, '../tokens-contrast.css')

const root = parseBlock(v2Css, ':root', 'tokens-v2.css')
const contrastDark = {
  ...root,
  ...parseBlock(contrastCss, ":root[data-theme='contrast-dark']", 'tokens-contrast.css'),
}
const contrastLight = parseBlock(
  contrastCss,
  ":root[data-theme='contrast-light']",
  'tokens-contrast.css',
)
const consoleStart = contrastCss.indexOf('/* === Konsole')
const consoleBase = parseBlock(
  contrastCss.slice(consoleStart),
  ":root[data-theme='contrast-dark'],\n:root[data-theme='contrast-light']",
  'tokens-contrast.css',
)

const AAA = 7
const GRAPHIC = 3

const THEMES = {
  'contrast-dark': contrastDark,
  'contrast-light': contrastLight,
} as const

const hex = (tokens: Record<string, string>, name: string): string => {
  const value = tokens[name]
  if (value === undefined || !/^#[0-9a-f]{6}$/i.test(value)) {
    throw new Error(`${name} ist kein #rrggbb-Wert: ${String(value)}`)
  }
  return value
}

describe.each(Object.entries(THEMES))('Kontrast-Theme %s', (_name, tokens) => {
  const surfaces = ['--ds-surface-0', '--ds-surface-1', '--ds-surface-2']

  it.each(['--ds-text', '--ds-text-2', '--ds-text-3'])(
    '%s erreicht auf den Flächen 0–2 mindestens 7:1',
    (token) => {
      for (const surface of surfaces) {
        expect(contrastRatio(hex(tokens, token), hex(tokens, surface))).toBeGreaterThanOrEqual(AAA)
      }
    },
  )

  it.each([
    '--ds-accent',
    '--ds-link',
    '--ds-heading-accent',
    '--ds-title-gold',
    '--ds-title-blue',
  ])('%s erreicht auf den Flächen 0–2 mindestens 7:1', (token) => {
    for (const surface of surfaces) {
      expect(contrastRatio(hex(tokens, token), hex(tokens, surface))).toBeGreaterThanOrEqual(AAA)
    }
  })

  it.each(['--ds-success', '--ds-warning', '--ds-danger', '--ds-info'])(
    'Status %s erreicht auf den Flächen 0–2 mindestens 7:1',
    (token) => {
      for (const surface of surfaces) {
        expect(contrastRatio(hex(tokens, token), hex(tokens, surface))).toBeGreaterThanOrEqual(AAA)
      }
    },
  )

  it('Rahmen erreichen auf den Flächen 0–2 mindestens 3:1', () => {
    for (const border of ['--ds-border', '--ds-border-strong']) {
      for (const surface of surfaces) {
        expect(contrastRatio(hex(tokens, border), hex(tokens, surface))).toBeGreaterThanOrEqual(
          GRAPHIC,
        )
      }
    }
  })

  it('Hellgold-Buttons: dunkle Schrift ohne Kontur erreicht mindestens 7:1', () => {
    expect(tokens['--ds-btn-gold-contour']).toBe('none')
    for (const fill of ['--ds-btn-gold', '--ds-btn-gold-hover', '--ds-btn-gold-active']) {
      expect(
        contrastRatio(hex(tokens, '--ds-btn-gold-text'), hex(tokens, fill)),
      ).toBeGreaterThanOrEqual(AAA)
    }
  })

  it('weiße Schrift auf Gold-Flächen erreicht mindestens 7:1', () => {
    for (const fill of ['--ds-accent-fill', '--ds-accent-fill-hover']) {
      expect(
        contrastRatio(hex(tokens, '--ds-on-accent'), hex(tokens, fill)),
      ).toBeGreaterThanOrEqual(AAA)
    }
  })
})

describe('Konsole in den Kontrast-Themes', () => {
  const surface = hex(consoleBase, '--ds-console-panel')

  it('verwendet flache Flächen ohne Raster', () => {
    expect(consoleBase['--ds-console-lcd-grid']).toBe('none')
    expect(consoleBase['--ds-console-lcd']).toBe('#000000')
  })

  it.each(['--ds-console-text', '--ds-console-muted', '--ds-console-gold', '--ds-console-danger'])(
    '%s erreicht mindestens 7:1 auf Panel und Anzeige',
    (token) => {
      for (const bg of [surface, hex(consoleBase, '--ds-console-lcd')]) {
        expect(contrastRatio(hex(consoleBase, token), bg)).toBeGreaterThanOrEqual(AAA)
      }
    },
  )

  it.each(['--ds-console-edge', '--ds-console-btn-edge', '--ds-console-focus'])(
    '%s erreicht mindestens 3:1 auf dem Panel',
    (token) => {
      expect(contrastRatio(hex(consoleBase, token), surface)).toBeGreaterThanOrEqual(GRAPHIC)
    },
  )
})

describe.each([
  ['Dunkel', root],
  ['Hell (.light-theme)', parseBlock(v2Css, '.light-theme', 'tokens-v2.css')],
  ['Hell (data-theme)', parseBlock(v2Css, ":root[data-theme='light']", 'tokens-v2.css')],
])('Konsole im Theme %s', (_name, tokens) => {
  const AA = 4.5
  const grounds = [
    '--ds-console-panel',
    '--ds-console-lcd',
    '--ds-console-key',
    '--ds-console-key-hover',
  ]

  it.each(['--ds-console-text', '--ds-console-muted', '--ds-console-gold', '--ds-console-danger'])(
    '%s erreicht mindestens 4,5:1 auf Panel, Anzeige und Tasten',
    (token) => {
      for (const ground of grounds) {
        expect(contrastRatio(hex(tokens, token), hex(tokens, ground))).toBeGreaterThanOrEqual(AA)
      }
    },
  )

  it.each(['--ds-console-btn-edge', '--ds-console-focus'])(
    '%s erreicht mindestens 3:1 auf Panel, Anzeige und Tasten',
    (token) => {
      for (const ground of grounds) {
        expect(contrastRatio(hex(tokens, token), hex(tokens, ground))).toBeGreaterThanOrEqual(
          GRAPHIC,
        )
      }
    },
  )
})
