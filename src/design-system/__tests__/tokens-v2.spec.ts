import { describe, expect, it } from 'vitest'
import tokens from '../tokens-v2.json'
import {
  breakpointsV2,
  colorCssVarV2,
  colorTokenV2,
  controlSizesV2,
  cssVarV2,
  themeColorsV2,
} from '../tokens-v2'
import {
  collectTokens,
  contrastRatio,
  normalize,
  parseBlock,
  readRelative,
  type TokenLeaf,
} from './tokenTestUtils'

const base = import.meta.url
const v2Css = readRelative(base, '../tokens-v2.css')
const v1Css = readRelative(base, '../tokens.css')
const mainCss = readRelative(base, '../../assets/main.css')

const rootBlock = parseBlock(v2Css, ':root', 'tokens-v2.css')
const lightBlock = parseBlock(v2Css, '.light-theme', 'tokens-v2.css')
const dataThemeLightBlock = parseBlock(v2Css, ":root[data-theme='light']", 'tokens-v2.css')
const allTokens = collectTokens(tokens)
const withCss = allTokens.filter(
  (token): token is TokenLeaf & { cssVar: string } => token.cssVar !== undefined,
)

const THEMES = ['dark', 'light'] as const
const TEXT_TOKENS = ['text', 'text2', 'text3'] as const
const SURFACE_TOKENS = ['surface0', 'surface1', 'surface2'] as const
const STATUS_TOKENS = ['success', 'warning', 'danger', 'info', 'link'] as const
const AA = 4.5

describe('tokens-v2.json ↔ tokens-v2.css', () => {
  it('definiert jedes Token mit CSS-Variable im passenden Block mit identischem Wert', () => {
    expect(withCss.length).toBeGreaterThan(80)
    const mismatches = withCss.flatMap((token) => {
      const block = token.path.includes('light') ? lightBlock : rootBlock
      const actual = block[token.cssVar]
      const expected = normalize(token.value)
      return actual === expected
        ? []
        : [`${token.path} (${token.cssVar}): css=${actual} json=${expected}`]
    })
    expect(mismatches).toEqual([])
  })

  it('hat in :root keine Variable ohne JSON-Eintrag', () => {
    const declared = new Set(withCss.map((token) => token.cssVar))
    expect(Object.keys(rootBlock).filter((variable) => !declared.has(variable))).toEqual([])
  })

  it('hat für Dark und Light dieselben Farb- und Effekt-Tokens', () => {
    expect(Object.keys(tokens.color.light).sort()).toEqual(Object.keys(tokens.color.dark).sort())
    expect(Object.keys(tokens.effect.light).sort()).toEqual(Object.keys(tokens.effect.dark).sort())
  })

  it('spiegelt html[data-theme=light] vollständig aus .light-theme', () => {
    expect(dataThemeLightBlock).toEqual(lightBlock)
  })

  it('deklariert Composite-Tokens mit var(--ds-…) auch in .light-theme', () => {
    const composites = Object.entries(rootBlock).filter(([, value]) => value.includes('var(--ds-'))
    expect(composites.length).toBeGreaterThan(0)
    const missingInLight = composites
      .filter(([variable]) => lightBlock[variable] === undefined)
      .map(([variable]) => variable)
    expect(missingInLight).toEqual([])
  })
})

describe('Namespace und Einbindung', () => {
  it('nutzt ausschließlich --ds-* und kollidiert nicht mit v1', () => {
    const v2Variables = [...Object.keys(rootBlock), ...Object.keys(lightBlock)]
    expect(v2Variables.filter((variable) => !variable.startsWith('--ds-'))).toEqual([])

    const v1Variables = new Set([
      ...Object.keys(parseBlock(v1Css, ':root', 'tokens.css')),
      ...Object.keys(parseBlock(v1Css, '.light-theme', 'tokens.css')),
    ])
    expect(v2Variables.filter((variable) => v1Variables.has(variable))).toEqual([])
  })

  it('wird in main.css nach tokens.css importiert', () => {
    const v1Index = mainCss.indexOf("@import '../design-system/tokens.css';")
    const v2Index = mainCss.indexOf("@import '../design-system/tokens-v2.css';")
    expect(v1Index).toBeGreaterThanOrEqual(0)
    expect(v2Index).toBeGreaterThan(v1Index)
  })
})

describe('Kontrast (WCAG AA, mindestens 4.5:1)', () => {
  it.each(THEMES)('%s: Text 1–3 auf Fläche 0–2', (theme) => {
    const colors = themeColorsV2(theme)
    const failures = TEXT_TOKENS.flatMap((text) =>
      SURFACE_TOKENS.flatMap((surface) => {
        const ratio = contrastRatio(colors[text], colors[surface])
        return ratio >= AA ? [] : [`${text} auf ${surface}: ${ratio.toFixed(2)}`]
      }),
    )
    expect(failures).toEqual([])
  })

  it.each(THEMES)('%s: Text auf gefüllter Goldfläche und deren Hover', (theme) => {
    const colors = themeColorsV2(theme)
    expect(contrastRatio(colors.onAccent, colors.accentFill)).toBeGreaterThanOrEqual(AA)
    expect(contrastRatio(colors.onAccent, colors.accentFillHover)).toBeGreaterThanOrEqual(AA)
  })

  it.each(THEMES)('%s: gefüllte Goldfläche hebt sich mind. 3:1 von der Fläche ab', (theme) => {
    const colors = themeColorsV2(theme)
    const failures = (['surface0', 'surface1'] as const).flatMap((surface) => {
      const ratio = contrastRatio(colors.accentFill, colors[surface])
      return ratio >= 3 ? [] : [`accentFill auf ${surface}: ${ratio.toFixed(2)}`]
    })
    expect(failures).toEqual([])
  })

  it.each(THEMES)('%s: Schrift auf goldenen Buttons ist weiß', (theme) => {
    expect(colorTokenV2(theme, 'onAccent')).toBe('#ffffff')
  })

  it.each(THEMES)(
    '%s: Akzent (Primär-Button, Fokus) als Fläche mind. 3:1 (WCAG 1.4.11)',
    (theme) => {
      const colors = themeColorsV2(theme)
      const failures = (['surface0', 'surface1'] as const).flatMap((surface) => {
        const ratio = contrastRatio(colors.accent, colors[surface])
        return ratio >= 3 ? [] : [`accent auf ${surface}: ${ratio.toFixed(2)}`]
      })
      expect(failures).toEqual([])
    },
  )

  it.each(THEMES)('%s: Hero-Titel (Gold und Logo-Blau) auf der Seitenfläche', (theme) => {
    const colors = themeColorsV2(theme)
    const failures = (['titleGold', 'titleBlue'] as const).flatMap((title) => {
      const ratio = contrastRatio(colors[title], colors.surface0)
      return ratio >= AA ? [] : [`${title} auf surface0: ${ratio.toFixed(2)}`]
    })
    expect(failures).toEqual([])
  })

  it('Hero-Titel nutzt die vorgegebenen Hexwerte je Theme', () => {
    expect([colorTokenV2('light', 'titleGold'), colorTokenV2('light', 'titleBlue')]).toEqual([
      '#775115',
      '#0058a0',
    ])
    expect([colorTokenV2('dark', 'titleGold'), colorTokenV2('dark', 'titleBlue')]).toEqual([
      '#e6bc76',
      '#48a0d8',
    ])
  })

  it.each(THEMES)('%s: Text auf gefüllter Erfolgs-Fläche', (theme) => {
    const colors = themeColorsV2(theme)
    expect(contrastRatio(colors.onSuccess, colors.success)).toBeGreaterThanOrEqual(AA)
  })

  it.each(THEMES)('%s: Status- und Linkfarben als Text auf Panel', (theme) => {
    const colors = themeColorsV2(theme)
    const failures = STATUS_TOKENS.flatMap((status) => {
      const ratio = contrastRatio(colors[status], colors.surface1)
      return ratio >= AA ? [] : [`${status} auf surface1: ${ratio.toFixed(2)}`]
    })
    expect(failures).toEqual([])
  })
})

describe('tokens-v2.ts', () => {
  it('liefert Farbwerte, Variablennamen und var()-Ausdrücke', () => {
    expect(colorTokenV2('dark', 'accent')).toBe('#d4a257')
    expect(colorTokenV2('light', 'accent')).toBe('#8f6320')
    expect(colorCssVarV2('text2')).toBe('--ds-text-2')
    expect(cssVarV2('text2')).toBe('var(--ds-text-2)')
    expect(cssVarV2('surface1', '#111d33')).toBe('var(--ds-surface-1, #111d33)')
  })

  it('liefert eine flache Farbkarte je Theme', () => {
    expect(Object.keys(themeColorsV2('dark'))).toEqual(Object.keys(tokens.color.dark))
    expect(themeColorsV2('light').surface0).toBe('#f6f5f1')
  })

  it('liefert Größen und Breakpoints als Zahlen', () => {
    expect(controlSizesV2).toEqual({ sm: 28, md: 36, lg: 40, row: 44 })
    expect(breakpointsV2).toEqual({ phone: 480, tablet: 768, desktop: 1024 })
  })
})

describe('Hellgold-Buttons', () => {
  const INK = '#2a1a04'
  const stops = (block: Record<string, string | undefined>, name: string) =>
    block[name]?.match(/#[0-9a-f]{6}/gi) ?? []
  const GRADS = ['--ds-btn-gold-bg', '--ds-btn-gold-bg-hover', '--ds-btn-gold-bg-active']
  const SOLIDS = ['--ds-btn-gold', '--ds-btn-gold-hover', '--ds-btn-gold-active']
  const goldColors = (block: Record<string, string | undefined>) => [
    ...GRADS.flatMap((name) => stops(block, name)),
    ...SOLIDS.map((name) => block[name] ?? ''),
  ]

  it('dunkel: Schrift #2a1a04 hält auf jeder Goldstufe mindestens 6,8:1', () => {
    expect(rootBlock['--ds-btn-gold-text']).toBe(INK)
    expect(rootBlock['--ds-btn-gold-contour']).toBe('none')
    for (const name of GRADS) expect(stops(rootBlock, name)).toHaveLength(3)
    for (const color of goldColors(rootBlock)) {
      expect(contrastRatio(INK, color)).toBeGreaterThanOrEqual(6.8)
    }
  })

  it.each([
    ['light (.light-theme)', lightBlock],
    ["light ([data-theme='light'])", dataThemeLightBlock],
  ] as const)('%s: weiße Schrift mit Kontur #2a1a04 und Rahmen #7a5218', (_name, block) => {
    expect(block['--ds-btn-gold-text']).toBe('#ffffff')
    const contour = block['--ds-btn-gold-contour'] ?? ''
    expect(contour.match(/#2a1a04/g)).toHaveLength(8)
    expect(block['--ds-btn-gold-icon-contour']?.match(/drop-shadow\(/g)).toHaveLength(4)
    for (const name of GRADS) expect(stops(block, name)).toHaveLength(3)
    // Kontur gegen Gold (WCAG 2.2, Note 5: schmaler Umriss zählt zum Buchstaben)
    for (const color of goldColors(block)) {
      expect(contrastRatio(INK, color)).toBeGreaterThanOrEqual(6.8)
    }
    expect(contrastRatio('#ffffff', INK)).toBeGreaterThanOrEqual(16.8)
    // Rahmen gegen helle Seiten (1.4.11) und Fokusring
    expect(block['--ds-btn-gold-border']).toBe('#7a5218')
    // Seite und Karte: mindestens 6,3:1; Fläche 2 (Eingabefelder, Tasten) mindestens 3:1
    expect(contrastRatio('#7a5218', block['--ds-surface-0'] ?? '')).toBeGreaterThanOrEqual(6.3)
    expect(contrastRatio('#7a5218', block['--ds-surface-1'] ?? '')).toBeGreaterThanOrEqual(6.3)
    for (const surface of ['--ds-surface-0', '--ds-surface-1', '--ds-surface-2']) {
      expect(contrastRatio('#7a5218', block[surface] ?? '')).toBeGreaterThanOrEqual(3)
      expect(
        contrastRatio(block['--ds-btn-gold-focus'] ?? '', block[surface] ?? ''),
      ).toBeGreaterThanOrEqual(3)
    }
  })

  it('dunkel: Goldfläche und Fokusring heben sich von den Navy-Flächen ab', () => {
    for (const surface of ['--ds-surface-0', '--ds-surface-1', '--ds-surface-2']) {
      for (const color of goldColors(rootBlock)) {
        expect(contrastRatio(color, rootBlock[surface] ?? '')).toBeGreaterThanOrEqual(3)
      }
      expect(
        contrastRatio(rootBlock['--ds-btn-gold-focus'] ?? '', rootBlock[surface] ?? ''),
      ).toBeGreaterThanOrEqual(3)
    }
  })

  it('Primär-Buttons, Play, Hero-Button und aktiver Sprachknopf nutzen die Tokens', () => {
    for (const path of [
      '../../components/ui/UiButton.vue',
      '../../components/ui/UiIconButton.vue',
      '../../assets/kodini-landing-modern.css',
    ]) {
      const source = readRelative(base, path)
      for (const token of [
        'background-image: var(--ds-btn-gold-bg)',
        'background-image: var(--ds-btn-gold-bg-hover)',
        'background-image: var(--ds-btn-gold-bg-active)',
        'color: var(--ds-btn-gold-text)',
        'text-shadow: var(--ds-btn-gold-contour)',
        'outline: 3px solid var(--ds-btn-gold-focus)',
        '@media (forced-colors: active)',
        'min-height: 44px',
      ]) {
        expect(source, `${path}: ${token}`).toContain(token)
      }
      expect(source).not.toMatch(/accent-fill-grad/)
    }
    expect(mainCss).toMatch(
      /\.global-nav-lang-btn\.active \{[^}]*background-image: var\(--ds-btn-gold-bg\) !important;[^}]*color: var\(--ds-btn-gold-text\) !important;/,
    )
  })
})
