import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import BlogPage from '../../../views/BlogPage.vue'
import { useTranslation } from '../../../composables/useTranslation'
import { mountPage } from '../../../views/__tests__/pageTestUtils'
import BlogVideo from '../BlogVideo.vue'

const ID = 's0JyfQJR3NA'

const mountVideo = () =>
  mount(BlogVideo, {
    props: {
      youtubeId: ID,
      title: 'Titel',
      poster: '/poster.webp',
      posterAlt: 'Vorschau',
      playLabel: 'Video abspielen',
      linkLabel: 'Auf YouTube ansehen',
    },
  })

describe('BlogVideo', () => {
  it('lädt vor dem Klick nichts von YouTube und verlinkt das Video', () => {
    const wrapper = mountVideo()
    expect(wrapper.find('iframe').exists()).toBe(false)
    expect(wrapper.get('img').attributes('src')).toBe('/poster.webp')
    expect(wrapper.get('.blog-video__poster').attributes('href')).toBe(`https://youtu.be/${ID}`)
  })

  it('ersetzt die Vorschau beim Klick durch den Player von youtube-nocookie.com', async () => {
    const wrapper = mountVideo()
    await wrapper.get('.blog-video__poster').trigger('click')
    expect(wrapper.find('.blog-video__poster').exists()).toBe(false)
    expect(wrapper.get('iframe').attributes('src')).toBe(
      `https://www.youtube-nocookie.com/embed/${ID}?autoplay=1&rel=0`,
    )
    expect(wrapper.get('iframe').attributes('title')).toBe('Titel')
  })

  it('lässt Strg-Klick als normalen Link durch', async () => {
    const wrapper = mountVideo()
    await wrapper.get('.blog-video__poster').trigger('click', { ctrlKey: true })
    expect(wrapper.find('iframe').exists()).toBe(false)
  })
})

describe('BlogVideo unter Cross-Origin-Isolation (COEP require-corp)', () => {
  beforeEach(() => {
    vi.stubGlobal('crossOriginIsolated', true)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    Reflect.deleteProperty(HTMLIFrameElement.prototype, 'credentialless')
  })

  it('bettet den Player als credentialless iframe ein, wenn der Browser das kann', async () => {
    const setCredentialless = vi.fn()
    Object.defineProperty(HTMLIFrameElement.prototype, 'credentialless', {
      configurable: true,
      get: () => false,
      set: setCredentialless,
    })
    const wrapper = mountVideo()
    await wrapper.get('.blog-video__poster').trigger('click')
    expect(wrapper.find('iframe').exists()).toBe(true)
    expect(setCredentialless).toHaveBeenCalledWith(true)
  })

  it('bleibt sonst beim Link zu YouTube statt eines gesperrten Players', async () => {
    const wrapper = mountVideo()
    await wrapper.get('.blog-video__poster').trigger('click')
    expect(wrapper.find('iframe').exists()).toBe(false)
    expect(wrapper.find('.blog-video__poster').exists()).toBe(true)
  })
})

describe('Blog-Artikel mit Video', () => {
  beforeEach(() => {
    useTranslation().setLanguage('de')
  })

  it.each([
    ['de', 'Video-Tutorial'],
    ['en', 'Video tutorial'],
  ] as const)('%s: Kennzeichnung und Video vor dem Inhaltsverzeichnis', async (lang, label) => {
    const wrapper = mountPage(BlogPage)
    useTranslation().setLanguage(lang)
    await wrapper.vm.$nextTick()
    expect(wrapper.get('.blog-header .blog-badge').text()).toBe(label)
    const html = wrapper.html()
    expect(html.indexOf(`data-youtube-id="${ID}"`)).toBeGreaterThan(-1)
    expect(html.indexOf(`data-youtube-id="${ID}"`)).toBeLessThan(html.indexOf('table-of-contents'))
  })
})
