import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'

type Listener = (event: { matches: boolean }) => void

/** Stellt window.matchMedia für `(prefers-contrast: more)` bereit und liefert einen Auslöser. */
function stubContrast(initial: boolean) {
  const listeners: Listener[] = []
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({
      matches: initial,
      addEventListener: (_: string, listener: Listener) => listeners.push(listener),
      removeEventListener: vi.fn(),
    })),
  )
  window.matchMedia = globalThis.matchMedia
  return (matches: boolean) => listeners.forEach((listener) => listener({ matches }))
}

async function load() {
  vi.resetModules()
  return import('../useTheme')
}

const wrappers: { unmount: () => void }[] = []

function mountTheme(useTheme: () => unknown) {
  const wrapper = mount(
    defineComponent({
      setup() {
        useTheme()
        return () => h('div')
      },
    }),
  )
  wrappers.push(wrapper)
}

beforeEach(() => {
  localStorage.clear()
  document.body.className = ''
  document.documentElement.removeAttribute('data-theme')
})

afterEach(() => {
  // Unmount trennt Listener und Observer, sonst arbeiten alte Instanzen gegeneinander.
  wrappers.splice(0).forEach((wrapper) => wrapper.unmount())
  vi.unstubAllGlobals()
})

describe('parseTheme / composeTheme', () => {
  it('zerlegt alle vier data-theme-Werte', async () => {
    stubContrast(false)
    const { parseTheme } = await load()
    expect(parseTheme('dark')).toEqual({ scheme: 'dark', highContrast: false })
    expect(parseTheme('light')).toEqual({ scheme: 'light', highContrast: false })
    expect(parseTheme('contrast-dark')).toEqual({ scheme: 'dark', highContrast: true })
    expect(parseTheme('contrast-light')).toEqual({ scheme: 'light', highContrast: true })
  })

  it('lehnt unbekannte Werte ab', async () => {
    stubContrast(false)
    const { parseTheme } = await load()
    expect(parseTheme('contrast-')).toBeNull()
    expect(parseTheme('sepia')).toBeNull()
    expect(parseTheme(undefined)).toBeNull()
    expect(parseTheme(42)).toBeNull()
  })

  it('setzt Schema und Kontrast wieder zusammen', async () => {
    stubContrast(false)
    const { composeTheme } = await load()
    expect(composeTheme('dark', false)).toBe('dark')
    expect(composeTheme('light', true)).toBe('contrast-light')
  })
})

describe('useTheme', () => {
  it('nutzt ohne Systemwunsch dark bzw. light und setzt body.light-theme nur bei light', async () => {
    stubContrast(false)
    const { setTheme } = useTheme_(await load())
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
    expect(document.body.classList.contains('light-theme')).toBe(false)

    setTheme('light')
    await nextTick()
    expect(document.documentElement.getAttribute('data-theme')).toBe('light')
    expect(document.body.classList.contains('light-theme')).toBe(true)
  })

  it('wählt bei „Mehr Kontrast“ ein Kontrast-Theme, ohne body.light-theme', async () => {
    stubContrast(true)
    localStorage.setItem('theme', 'light')
    const mod = await load()
    useTheme_(mod)
    expect(document.documentElement.getAttribute('data-theme')).toBe('contrast-light')
    expect(document.body.classList.contains('light-theme')).toBe(false)
  })

  it('speichert nur das Farbschema, nie einen Kontrast-Wert', async () => {
    stubContrast(true)
    const mod = await load()
    const { setTheme } = useTheme_(mod)
    setTheme('light')
    await nextTick()
    expect(localStorage.getItem('theme')).toBe('light')
    expect(localStorage.getItem('playlist-generator-theme')).toBe('light')
  })

  it('folgt der Systemeinstellung live', async () => {
    const trigger = stubContrast(false)
    const mod = await load()
    useTheme_(mod)
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')

    trigger(true)
    await nextTick()
    expect(document.documentElement.getAttribute('data-theme')).toBe('contrast-dark')

    trigger(false)
    await nextTick()
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
  })

  it('stellt das Kontrast-Präfix wieder her, wenn die Navigation nur dark/light setzt', async () => {
    stubContrast(true)
    const mod = await load()
    useTheme_(mod)
    expect(document.documentElement.getAttribute('data-theme')).toBe('contrast-dark')

    document.documentElement.setAttribute('data-theme', 'light')
    await new Promise((resolve) => setTimeout(resolve, 0))
    await nextTick()
    expect(document.documentElement.getAttribute('data-theme')).toBe('contrast-light')
    expect(localStorage.getItem('theme')).toBe('light')
  })
})

function useTheme_(mod: { useTheme: () => ReturnType<typeof import('../useTheme').useTheme> }) {
  let api!: ReturnType<typeof import('../useTheme').useTheme>
  mountTheme(() => {
    api = mod.useTheme()
  })
  return api
}
