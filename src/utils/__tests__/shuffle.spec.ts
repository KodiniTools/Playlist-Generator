import { describe, expect, it } from 'vitest'
import { insertRandomly, shuffle, spreadShuffle } from '../shuffle'

/** Reproduzierbare Zufallsquelle (Mulberry32). */
function seeded(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const sameNeighbours = (keys: readonly (string | null)[]) =>
  keys.reduce((n, key, i) => n + (i > 0 && key !== null && key === keys[i - 1] ? 1 : 0), 0)

describe('shuffle', () => {
  it('liefert eine Permutation und lässt die Eingabe unverändert', () => {
    const input = [1, 2, 3, 4, 5]
    const result = shuffle(input, seeded(1))
    expect(input).toEqual([1, 2, 3, 4, 5])
    expect([...result].sort()).toEqual(input)
  })

  it('ist ungefähr gleichverteilt', () => {
    const random = seeded(2)
    const firsts = new Map<number, number>()
    for (let i = 0; i < 6000; i++) {
      const first = shuffle([0, 1, 2, 3, 4, 5], random)[0]!
      firsts.set(first, (firsts.get(first) ?? 0) + 1)
    }
    for (const count of firsts.values()) expect(count).toBeGreaterThan(850)
  })
})

describe('spreadShuffle', () => {
  const tracks = (spec: Record<string, number>) =>
    Object.entries(spec).flatMap(([artist, n]) =>
      Array.from({ length: n }, (_, i) => ({ id: `${artist}${i}`, artist })),
    )

  it('trennt Titel desselben Interpreten, wenn das möglich ist', () => {
    const input = tracks({ A: 4, B: 4, C: 4 })
    const random = seeded(3)
    for (let run = 0; run < 500; run++) {
      const result = spreadShuffle(input, (t) => t.artist, random)
      expect(result.map((t) => t.id).sort()).toEqual(input.map((t) => t.id).sort())
      expect(sameNeighbours(result.map((t) => t.artist))).toBe(0)
    }
  })

  it('schafft auch knappe Fälle (5 von 9 Titeln vom selben Interpreten)', () => {
    const input = tracks({ A: 5, B: 2, C: 2 })
    const random = seeded(4)
    for (let run = 0; run < 500; run++) {
      const keys = spreadShuffle(input, (t) => t.artist, random).map((t) => t.artist)
      expect(sameNeighbours(keys)).toBe(0)
      expect(keys[0]).toBe('A')
      expect(keys[8]).toBe('A')
    }
  })

  it('hält Wiederholungen minimal, wenn ein Interpret überwiegt', () => {
    const input = tracks({ A: 6, B: 2 })
    const keys = spreadShuffle(input, (t) => t.artist, seeded(5)).map((t) => t.artist)
    // A B A B A A A A wäre schlecht; best möglich sind 3 Wiederholungen.
    expect(sameNeighbours(keys)).toBe(3)
  })

  it('mischt Titel ohne Interpret frei dazwischen und bleibt zufällig', () => {
    const input = [...tracks({ A: 3 }), { id: 'x', artist: null }, { id: 'y', artist: null }]
    const random = seeded(6)
    const orders = new Set<string>()
    for (let run = 0; run < 300; run++) {
      const result = spreadShuffle(input, (t) => t.artist, random)
      expect(sameNeighbours(result.map((t) => t.artist))).toBe(0)
      orders.add(result.map((t) => t.id).join())
    }
    // A x A y A und A y A x A, je mit 3! Anordnungen der A-Titel.
    expect(orders.size).toBe(12)
  })

  it('verhält sich ohne wiederholte Schlüssel wie shuffle', () => {
    const input = ['a', 'b', 'c', 'd']
    expect(spreadShuffle(input, () => null, seeded(7))).toEqual(shuffle(input, seeded(7)))
    expect(spreadShuffle([], () => null)).toEqual([])
  })
})

describe('insertRandomly', () => {
  it('behält die bestehende Reihenfolge und fügt alle neuen Einträge ein', () => {
    const random = seeded(8)
    const positions = new Set<number>()
    for (let run = 0; run < 200; run++) {
      const result = insertRandomly(['a', 'b', 'c'], ['x', 'y'], random)
      expect(result.filter((v) => 'abc'.includes(v))).toEqual(['a', 'b', 'c'])
      expect([...result].sort()).toEqual(['a', 'b', 'c', 'x', 'y'])
      positions.add(result.indexOf('x'))
    }
    expect(positions.size).toBe(5)
  })
})
