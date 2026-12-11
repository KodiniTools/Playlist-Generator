import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick, ref } from 'vue'
import { useAudioPlayer } from '../useAudioPlayer'

const makeFiles = (n: number) =>
  Array.from({ length: n }, (_, i) => new File(['x'], `t${String(i).padStart(2, '0')}.mp3`))

function setup(n: number) {
  const files = ref<File[]>(makeFiles(n))
  let player!: ReturnType<typeof useAudioPlayer>
  const wrapper = mount(
    defineComponent({
      setup() {
        player = useAudioPlayer(files)
        return () => null
      },
    }),
  )
  return { files, player, wrapper }
}

const names = (tracks: readonly { name: string }[]) => tracks.map((t) => t.name)

describe('useAudioPlayer – Zufallswiedergabe', () => {
  beforeEach(() => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined)
    vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {})
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
    URL.createObjectURL = vi.fn(() => 'blob:x')
    URL.revokeObjectURL = vi.fn()
  })
  afterEach(() => vi.restoreAllMocks())

  it('mischt nur die Abspielreihenfolge, die Playliste bleibt', () => {
    const { files, player } = setup(12)
    const before = files.value.slice()
    player.toggleShuffle()
    expect(player.shuffle.value).toBe(true)
    expect(files.value).toEqual(before)
    expect([...names(player.queue.value)].sort()).toEqual(names(player.playlist.value))
    expect(names(player.queue.value)).not.toEqual(names(player.playlist.value))

    player.toggleShuffle()
    expect(names(player.queue.value)).toEqual(names(player.playlist.value))
  })

  it('behält den laufenden Titel vorn und spielt mit Weiter in Zufallsfolge', () => {
    const { player } = setup(8)
    player.play(3)
    player.toggleShuffle()
    expect(player.queue.value[0]!.index).toBe(3)

    const played = [3]
    for (let i = 0; i < 7; i++) {
      player.next()
      played.push(player.currentTrackIndex.value)
    }
    expect(played).toEqual(player.queue.value.map((t) => t.index))
    expect(new Set(played).size).toBe(8)

    player.previous()
    expect(player.currentTrackIndex.value).toBe(played[6])
  })

  it('mischt am Ende einer Runde neu, ohne den letzten Titel zu wiederholen', () => {
    const { player } = setup(6)
    player.toggleShuffle()
    player.play(player.queue.value[0]!.index)
    for (let i = 0; i < 5; i++) player.next()
    const last = player.currentTrackIndex.value
    player.next()
    expect(player.currentTrackIndex.value).not.toBe(last)
    expect(player.queue.value).toHaveLength(6)
  })

  it('führt neue und entfernte Titel in der Zufallsfolge mit', async () => {
    const { files, player } = setup(5)
    player.toggleShuffle()
    const before = names(player.queue.value)
    const extra = new File(['x'], 'neu.mp3')
    files.value = [...files.value.filter((f) => f.name !== before[2]), extra]
    await nextTick()
    const after = names(player.queue.value)
    expect(after).toHaveLength(5)
    expect(after).toContain('neu.mp3')
    expect(after.filter((n) => n !== 'neu.mp3')).toEqual(before.filter((n) => n !== before[2]))
  })
})
