import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { usePlaylistStore } from '../playlist'

type PickerWindow = Window & { showSaveFilePicker?: unknown }

describe('playlist store – Speichern', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    delete (window as PickerWindow).showSaveFilePicker
    URL.createObjectURL = vi.fn(() => 'blob:test')
    URL.revokeObjectURL = vi.fn()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    delete (window as PickerWindow).showSaveFilePicker
  })

  it('lädt ohne Speicherdialog (Firefox, Safari) als Datei herunter', async () => {
    const store = usePlaylistStore()
    store.addFiles([new File(['x'], 'a.mp3')])
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      expect(this.download).toBe('meine_wiedergabeliste.m3u')
      expect(this.href).toBe('blob:test')
    })

    await expect(store.savePlaylist()).resolves.toBe(true)
    expect(click).toHaveBeenCalledOnce()
    const blob = vi.mocked(URL.createObjectURL).mock.calls[0]![0] as Blob
    expect(blob.type).toBe('audio/x-mpegurl')
    expect(blob.size).toBe(new TextEncoder().encode(store.playlistContent).length)
    expect(document.querySelector('a[download]')).toBeNull()
  })

  it('nutzt den Speicherdialog, wenn der Browser ihn hat', async () => {
    const write = vi.fn(async () => {})
    const picker = vi.fn(async () => ({
      createWritable: async () => ({ write, close: async () => {} }),
    }))
    Object.defineProperty(window, 'showSaveFilePicker', { value: picker, configurable: true })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click')
    const store = usePlaylistStore()
    store.addFiles([new File(['x'], 'a.mp3')])

    await expect(store.savePlaylist()).resolves.toBe(true)
    expect(picker).toHaveBeenCalledOnce()
    expect(write).toHaveBeenCalledWith(store.playlistContent)
    expect(click).not.toHaveBeenCalled()
  })

  it('meldet false ohne Inhalt', async () => {
    await expect(usePlaylistStore().savePlaylist()).resolves.toBe(false)
  })
})
