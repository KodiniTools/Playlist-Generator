import { ref, watch, onUnmounted } from 'vue'

export type Theme = 'dark' | 'light'
/** Alle data-theme-Werte, die die Tokens kennen. */
export type ThemeValue = Theme | 'contrast-dark' | 'contrast-light'

const CONTRAST_PREFIX = 'contrast-'

/**
 * Zerlegt einen data-theme-Wert in Farbschema und Kontrast-Flag.
 * Gibt null zurück, wenn der Wert kein bekanntes Theme ist.
 */
export function parseTheme(value: unknown): { scheme: Theme; highContrast: boolean } | null {
  if (typeof value !== 'string') return null
  const highContrast = value.startsWith(CONTRAST_PREFIX)
  const scheme = highContrast ? value.slice(CONTRAST_PREFIX.length) : value
  return scheme === 'dark' || scheme === 'light' ? { scheme, highContrast } : null
}

/** Baut aus Farbschema und Kontrast-Flag den data-theme-Wert. */
export function composeTheme(scheme: Theme, highContrast: boolean): ThemeValue {
  return highContrast ? `${CONTRAST_PREFIX}${scheme}` : scheme
}

const contrastQuery =
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-contrast: more)')
    : null

// Farbschema: nur 'dark' | 'light'. Der Schlüssel `theme` teilen sich alle KodiniTools-Seiten
// und die globale Navigation; Kontrast-Werte gehören nie dort hinein.
const currentTheme = ref<Theme>(
  parseTheme(localStorage.getItem('theme') || localStorage.getItem('playlist-generator-theme'))
    ?.scheme ?? 'dark',
)

// Kontrast folgt live der Systemeinstellung „Mehr Kontrast“ (prefers-contrast: more).
const highContrast = ref(Boolean(contrastQuery?.matches))
contrastQuery?.addEventListener?.('change', (event) => {
  highContrast.value = event.matches
})

/**
 * Setzt body.light-theme (App) und html[data-theme] (SSI-Partials) und folgt
 * theme-changed-Events der SSI-Navigation. Zusammengesetzt ergibt das data-theme
 * `dark`, `light`, `contrast-dark` oder `contrast-light` (Tokens: tokens-contrast.css).
 * body.light-theme gilt nur im normalen Hell-Theme: im Kontrast-Hell würde es die
 * Werte von :root überdecken.
 */
export function useTheme() {
  const toggleTheme = () => {
    currentTheme.value = currentTheme.value === 'dark' ? 'light' : 'dark'
  }

  const setTheme = (theme: Theme) => {
    currentTheme.value = theme
  }

  const applyTheme = () => {
    const value = composeTheme(currentTheme.value, highContrast.value)
    document.body.classList.toggle('light-theme', value === 'light')
    if (document.documentElement.getAttribute('data-theme') !== value) {
      document.documentElement.setAttribute('data-theme', value)
    }
  }

  // Watch for theme changes and apply to document
  watch(
    [currentTheme, highContrast],
    () => {
      // Dual-Key localStorage (global + app-specific), nur das Farbschema
      localStorage.setItem('theme', currentTheme.value)
      localStorage.setItem('playlist-generator-theme', currentTheme.value)
      applyTheme()
    },
    { immediate: true },
  )

  // Listen for theme-changed events from the global navigation (SSI include)
  const handleGlobalThemeChange = (e: Event) => {
    const parsed = parseTheme((e as CustomEvent<{ theme?: string } | undefined>).detail?.theme)
    if (parsed && parsed.scheme !== currentTheme.value) {
      currentTheme.value = parsed.scheme
    }
  }

  window.addEventListener('theme-changed', handleGlobalThemeChange)

  // MutationObserver on <html> to catch direct data-theme changes from SSI nav
  // This is the robust fallback: if the SSI nav changes data-theme directly
  // (without dispatching theme-changed event), we still detect and sync it.
  // Die Navigation kennt keine Kontrast-Werte und setzt nur 'dark' | 'light':
  // das Schema wird übernommen, das Kontrast-Präfix danach wiederhergestellt.
  const htmlThemeObserver = new MutationObserver(() => {
    const parsed = parseTheme(document.documentElement.getAttribute('data-theme'))
    if (!parsed) {
      applyTheme()
      return
    }
    if (parsed.scheme !== currentTheme.value) {
      currentTheme.value = parsed.scheme
    } else if (parsed.highContrast !== highContrast.value) {
      applyTheme()
    }
  })
  htmlThemeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  })

  onUnmounted(() => {
    window.removeEventListener('theme-changed', handleGlobalThemeChange)
    htmlThemeObserver.disconnect()
  })

  return {
    currentTheme,
    highContrast,
    toggleTheme,
    setTheme,
    isLight: () => currentTheme.value === 'light',
  }
}
