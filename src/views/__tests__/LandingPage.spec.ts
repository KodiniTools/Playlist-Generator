import { describe, it, expect, beforeEach, vi } from 'vitest'
import { nextTick } from 'vue'
import LandingPage from '../LandingPage.vue'
import { useTranslation } from '../../composables/useTranslation'
import { PAGE_LINKS, mountPage } from './pageTestUtils'

const KODINI_TOOL_URLS = [
  'https://kodinitools.com/playlistkonverter/',
  'https://kodinitools.com/audiokonverter/',
  'https://kodinitools.com/audionormalisierer/',
]

function mountLandingPage() {
  return mountPage(LandingPage)
}

describe('LandingPage – KodiniTools section', () => {
  beforeEach(() => {
    useTranslation().setLanguage('de')
  })

  it('links to the three KodiniTools', () => {
    const wrapper = mountLandingPage()
    const links = wrapper.findAll('a.tool-link-card')

    expect(links).toHaveLength(3)
    expect(links.map((l) => l.attributes('href'))).toEqual(KODINI_TOOL_URLS)
  })

  it('opens the tools in a new tab safely', () => {
    const wrapper = mountLandingPage()

    for (const link of wrapper.findAll('a.tool-link-card')) {
      expect(link.attributes('target')).toBe('_blank')
      expect(link.attributes('rel')).toBe('noopener noreferrer')
    }
  })

  it('renders translated titles in German and English', () => {
    const wrapper = mountLandingPage()
    const section = () => wrapper.find('#kodinitools')

    expect(section().text()).toContain('Audio Wiedergabeliste Konverter')
    expect(section().text()).toContain('Audio Konverter')
    expect(section().text()).toContain('Audio Normalizer')

    useTranslation().setLanguage('en')
    return wrapper.vm.$nextTick().then(() => {
      expect(section().text()).toContain('Audio Playlist Converter')
      expect(section().text()).toContain('Audio Converter')
      expect(section().text()).toContain('Audio Normalizer')
      // No untranslated keys leak into the DOM
      expect(section().text()).not.toContain('landing_tool')
    })
  })
})

describe('LandingPage – Kopfleiste', () => {
  beforeEach(() => {
    useTranslation().setLanguage('de')
  })

  it('nutzt den gemeinsamen AppHeader statt der Legacy-Kopfleiste', () => {
    const wrapper = mountLandingPage()
    const links = wrapper.findAll('header.app-header a.app-header__link')
    expect(links.map((link) => link.attributes('href'))).toEqual(PAGE_LINKS)
    expect(wrapper.find('.page-header').exists()).toBe(false)
    expect(wrapper.get('.hero-title').text()).toBe('M3U-Playlist aus MP3-Dateien erstellen')
  })
})

describe('LandingPage – Aufbau nach dem Vorbild Audio Normalizer', () => {
  beforeEach(() => {
    useTranslation().setLanguage('de')
  })

  it('hat die Sektionen Hero, So funktioniert’s, Funktionen, Vorteile, FAQ und weitere Tools in dieser Reihenfolge', () => {
    const wrapper = mountLandingPage()
    const sections = wrapper.findAll('.landing-page > section')
    expect(sections.map((section) => section.classes()[0])).toEqual([
      'hero',
      'howto',
      'features',
      'benefits',
      'faq',
      'tools-section',
    ])
    expect(wrapper.findAll('h1')).toHaveLength(1)
    expect(wrapper.findAll('.feature-card')).toHaveLength(6)
    // Funktionskarten ohne Symbole (Kodini 2026-12-21)
    expect(wrapper.findAll('.features .feature-card svg, .features .feature-icon')).toHaveLength(0)
    expect(wrapper.findAll('.benefit-card')).toHaveLength(3)
    expect(wrapper.findAll('.faq-item')).toHaveLength(7)
    expect(wrapper.findAll('.howto-step')).toHaveLength(3)
  })

  it('färbt im Titel nur das letzte Wort blau, der Titeltext bleibt vollständig', async () => {
    const wrapper = mountLandingPage()
    const title = () => wrapper.get('h1.hero-title')
    expect(title().text()).toBe('M3U-Playlist aus MP3-Dateien erstellen')
    expect(title().get('.hero-title-accent').text()).toBe('erstellen')

    useTranslation().setLanguage('en')
    await wrapper.vm.$nextTick()
    expect(title().text()).toBe('Create M3U Playlists from MP3 Files')
    expect(title().get('.hero-title-accent').text()).toBe('Files')
  })

  it('führt im Hero mit genau einem Button zur App', () => {
    const wrapper = mountLandingPage()
    const { t } = useTranslation()
    const links = wrapper.findAll('.hero a')
    expect(links).toHaveLength(1)
    expect(links[0]?.attributes('href')).toBe('/app')
    expect(links[0]?.text()).toBe(`${t.value('hero_cta')} →`)
  })

  it('zeigt das stumme Hero-Video der Sprache mit Poster und festen Maßen (kein Layout-Shift)', async () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
    const wrapper = mountLandingPage()
    const video = () => wrapper.get('.hero-media video')
    expect(video().attributes('src')).toMatch(/playlist-generator-landingpage-de\.mp4$/)
    expect(video().attributes('poster')).toMatch(/playlist-generator-landingpage-de\.webp$/)
    // Über Vite importiert (Hash-Name im Build), nicht aus public/: sonst liefert
    // ein Browser- oder Service-Worker-Cache nach einem Update die alte Datei.
    expect(video().attributes('src')).toContain('/assets/landing/')
    expect(video().attributes('poster')).toContain('/assets/landing/')
    expect(video().attributes('width')).toBe('1280')
    expect(video().attributes('height')).toBe('720')
    expect(video().attributes()).toHaveProperty('loop')
    expect(video().attributes()).toHaveProperty('playsinline')
    expect((video().element as HTMLVideoElement).muted).toBe(true)
    expect(video().attributes('aria-label')).toBe(useTranslation().t.value('hero_image_alt'))
    expect(play).toHaveBeenCalled()

    useTranslation().setLanguage('en')
    await wrapper.vm.$nextTick()
    expect(video().attributes('src')).toMatch(/playlist-generator-landingpage-en\.mp4$/)
    expect(video().attributes('poster')).toMatch(/playlist-generator-landingpage-en\.webp$/)
    play.mockRestore()
  })

  it('klappt FAQ-Antworten per Button auf und zu (aria-expanded)', async () => {
    const wrapper = mountLandingPage()
    const first = wrapper.get('.faq-item')
    const button = first.get('button.faq-question')
    expect(button.attributes('aria-expanded')).toBe('false')
    expect(first.get('.faq-answer').isVisible()).toBe(false)

    await button.trigger('click')
    expect(button.attributes('aria-expanded')).toBe('true')
    expect(first.classes()).toContain('faq-open')
    expect(first.get('.faq-answer').text()).toContain('M3U')

    await button.trigger('click')
    expect(button.attributes('aria-expanded')).toBe('false')
  })

  it('erklärt Ablauf und Pfade ohne Floskeln, in beiden Sprachen', async () => {
    const wrapper = mountLandingPage()
    const steps = () => wrapper.findAll('.howto-step h3').map((h) => h.text())
    expect(steps()).toEqual(['Dateien hinzufügen', 'Ordnen', 'Speichern'])
    expect(wrapper.text()).not.toMatch(/Canvas|Winamp|wie ein Profi|perfekt/)
    expect(wrapper.text()).toContain('ZIP')

    const pathQuestion = wrapper.findAll('.faq-item')[2]!
    expect(pathQuestion.get('.faq-question').text()).toContain(
      'Wo muss die gespeicherte M3U-Datei liegen?',
    )
    await pathQuestion.get('.faq-question').trigger('click')
    const answer = pathQuestion.get('.faq-answer')
    expect(answer.text()).toContain('Relativer Pfad')
    expect(answer.html()).toContain('D:\\Musik\\Album\\')

    useTranslation().setLanguage('en')
    await nextTick()
    expect(steps()).toEqual(['Add files', 'Arrange', 'Save'])
    expect(wrapper.text()).not.toMatch(/Canvas|Winamp|like a pro|perfect/)
  })
})

describe('LandingPage – Tutorial-Button', () => {
  beforeEach(() => {
    useTranslation().setLanguage('de')
  })

  function mountWithDialog() {
    return mountPage(LandingPage, { teleport: true })
  }

  it('steht unter den Funktionskarten und lädt vor dem Klick nichts', () => {
    const wrapper = mountWithDialog()
    const button = wrapper.get('.features .features-grid + .tutorial > button')
    expect(button.text()).toBe('Tutorial DE/EN')
    expect(wrapper.find('.tutorial-video').exists()).toBe(false)
  })

  it('spielt auf Deutsch das Video ohne Untertitel und entfernt es beim Schließen', async () => {
    const wrapper = mountWithDialog()
    await wrapper.get('.tutorial > button').trigger('click')
    const video = wrapper.get('[role="dialog"] video')
    expect(video.attributes('src')).toBe('/videos/playlist-generator.mp4')
    expect(video.attributes()).toHaveProperty('autoplay')
    expect(video.attributes()).toHaveProperty('controls')
    expect(video.find('track').exists()).toBe(false)

    await wrapper.get('[role="dialog"] .ui-icon-button').trigger('click')
    expect(wrapper.find('.tutorial-video').exists()).toBe(false)
  })

  it('zeigt auf Englisch dasselbe Video mit englischen Untertiteln', async () => {
    useTranslation().setLanguage('en')
    const wrapper = mountWithDialog()
    const button = wrapper.get('.tutorial > button')
    expect(button.text()).toBe('Tutorial DE/EN')
    await button.trigger('click')
    expect(wrapper.get('.tutorial-video').attributes('src')).toBe('/videos/playlist-generator.mp4')
    const track = wrapper.get('.tutorial-video track')
    expect(track.attributes('src')).toBe('/videos/playlist-generator.en.vtt')
    expect(track.attributes('srclang')).toBe('en')
    expect(track.attributes()).toHaveProperty('default')
  })

  it('meldet einen Ladefehler und versucht es beim nächsten Öffnen erneut', async () => {
    const wrapper = mountWithDialog()
    await wrapper.get('.tutorial > button').trigger('click')
    await wrapper.get('.tutorial-video').trigger('error')
    expect(wrapper.get('[role="alert"]').text()).toContain('konnte nicht geladen werden')

    await wrapper.get('[role="dialog"] .ui-icon-button').trigger('click')
    await wrapper.get('.tutorial > button').trigger('click')
    expect(wrapper.find('.tutorial-video').exists()).toBe(true)
  })
})
