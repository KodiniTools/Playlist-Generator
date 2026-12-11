import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { usePlaylistStore } from '../playlist'

const files = (prefix: string, n: number) =>
  Array.from({ length: n }, (_, i) => new File(['x'], `${prefix}${String(i).padStart(2, '0')}.mp3`))
const names = (list: readonly File[]) => list.map((f) => f.name)

/** MP3 nur mit ID3v1-Tag (Interpret ab Byte 33). */
const mp3 = (name: string, artist: string) => {
  const tag = new Uint8Array(128)
  tag.set([84, 65, 71], 0)
  tag.set(
    Array.from(artist, (c) => c.charCodeAt(0)),
    33,
  )
  return new File([new Uint8Array(64), tag], name)
}

describe('playlist store – Zufällig', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('mischt bei erneutem „Zufällig“ neu, je als eigener Undo-Schritt', () => {
    const store = usePlaylistStore()
    store.addFiles(files('t', 12))
    store.applySortOption('random')
    const first = names(store.files)

    let second = first
    for (let i = 0; i < 5 && second.join() === first.join(); i++) {
      store.applySortOption('random')
      second = names(store.files)
    }
    expect(second).not.toEqual(first)
    expect([...second].sort()).toEqual([...first].sort())

    store.undo()
    expect(store.sortOption).toBe('random')
  })

  it('fügt neue Titel zufällig ein, ohne die bestehende Reihenfolge zu ändern', () => {
    const store = usePlaylistStore()
    store.addFiles(files('a', 10))
    store.applySortOption('random')
    const before = names(store.files)

    store.addFiles(files('n', 3))
    const after = names(store.files)
    expect(after).toHaveLength(13)
    expect(after.filter((name) => name.startsWith('a'))).toEqual(before)
    expect(store.playlistContent.split('\n').filter((l) => l.endsWith('.mp3'))).toEqual(after)
  })

  it('sortiert andere Modi beim Hinzufügen weiterhin komplett', () => {
    const store = usePlaylistStore()
    store.addFiles(files('b', 2))
    store.addFiles(files('a', 2))
    expect(names(store.files)).toEqual(['a00.mp3', 'a01.mp3', 'b00.mp3', 'b01.mp3'])
  })

  it('verteilt Titel desselben Interpreten (aus den Tags)', async () => {
    const store = usePlaylistStore()
    const artists = ['Alpha', 'Beta', 'Gamma']
    store.addFiles(
      artists.flatMap((artist) => [1, 2, 3, 4].map((n) => mp3(`${artist}${n}.mp3`, artist))),
    )
    for (let i = 0; i < 50 && !store.playlistContent.includes('Gamma -'); i++) {
      await new Promise((r) => setTimeout(r, 10))
    }
    for (let run = 0; run < 20; run++) {
      store.applySortOption('random')
      const order = names(store.files).map((name) => name.replace(/\d\.mp3$/, ''))
      expect(order.some((artist, i) => i > 0 && artist === order[i - 1])).toBe(false)
    }
  })

  it('übernimmt eine Player-Reihenfolge als manuelle Sortierung (rückgängig machbar)', () => {
    const store = usePlaylistStore()
    store.addFiles(files('t', 4))
    const original = store.files.slice()
    const order = [original[2]!, original[0]!, original[3]!, original[1]!]

    expect(store.applyOrder(order)).toBe(true)
    expect(names(store.files)).toEqual(names(order))
    expect(store.sortOption).toBe('manual')
    expect(store.playlistContent.split('\n').filter((l) => l.endsWith('.mp3'))).toEqual(
      names(order),
    )

    store.undo()
    expect(store.files).toEqual(original)
    expect(store.sortOption).toBe('alphabetical')
  })

  it('lehnt Reihenfolgen ab, die nicht genau die Dateien der Liste enthalten', () => {
    const store = usePlaylistStore()
    store.addFiles(files('t', 3))
    const [a, b, c] = store.files
    expect(store.applyOrder([a!, b!])).toBe(false)
    expect(store.applyOrder([a!, a!, b!])).toBe(false)
    expect(store.applyOrder([a!, b!, new File(['x'], 'x.mp3')])).toBe(false)
    expect(store.files).toEqual([a, b, c])
  })
})
