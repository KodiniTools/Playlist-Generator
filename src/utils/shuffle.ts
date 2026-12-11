/** Zufallsquelle im Bereich [0, 1), austauschbar für Tests. */
export type RandomSource = () => number

/** Gleichverteilte Zufallsreihenfolge (Fisher-Yates) als neue Liste. */
export function shuffle<T>(items: readonly T[], random: RandomSource = Math.random): T[] {
  const result = items.slice()
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j]!, result[i]!]
  }
  return result
}

/**
 * Zufällige Reihenfolge, in der Einträge mit demselben Schlüssel (z. B. Interpret)
 * möglichst nicht direkt aufeinander folgen. Einträge ohne Schlüssel (`null`)
 * gelten als verschieden von allen anderen.
 *
 * Vorgehen: Schritt für Schritt wird ein zufälliger Eintrag gezogen, dessen
 * Schlüssel nicht dem vorigen entspricht (gewichtet nach Gruppengröße). Belegt
 * eine Gruppe mehr als die Hälfte des Rests, wird sie gezogen, damit es später
 * nicht zu erzwungenen Wiederholungen kommt. Nur wenn ein Abstand unmöglich ist
 * (z. B. fast nur ein Interpret), folgen gleiche Schlüssel aufeinander.
 */
export function spreadShuffle<T>(
  items: readonly T[],
  keyOf: (item: T) => string | null,
  random: RandomSource = Math.random,
): T[] {
  const groups = new Map<string, T[]>()
  const loose: T[] = []
  for (const item of items) {
    const key = keyOf(item)
    if (key === null) {
      loose.push(item)
      continue
    }
    const group = groups.get(key)
    if (group) group.push(item)
    else groups.set(key, [item])
  }
  // Ohne wiederholte Schlüssel ist jede Reihenfolge recht: reiner Zufall.
  if ([...groups.values()].every((group) => group.length < 2)) return shuffle(items, random)

  // Jede Gruppe vorab mischen, dann der Reihe nach entnehmen. Einträge ohne
  // Schlüssel bilden je eine eigene Gruppe der Größe 1.
  type Pool = { key: string | null; items: T[] }
  const pools: Pool[] = [...groups].map(([key, list]) => ({ key, items: shuffle(list, random) }))
  for (const item of loose) pools.push({ key: null, items: [item] })

  const result: T[] = []
  let remaining = items.length
  let lastKey: string | null = null
  const blocked = (pool: Pool) => lastKey !== null && pool.key === lastKey

  while (remaining > 0) {
    let forced: Pool | null = null
    let free = 0
    for (const pool of pools) {
      const count = pool.items.length
      if (count === 0 || blocked(pool)) continue
      free += count
      if (2 * count > remaining && (!forced || count > forced.items.length)) forced = pool
    }

    let chosen: Pool | undefined = forced ?? undefined
    if (!chosen && free > 0) {
      let target = Math.floor(random() * free)
      for (const pool of pools) {
        const count = pool.items.length
        if (count === 0 || blocked(pool)) continue
        if (target < count) {
          chosen = pool
          break
        }
        target -= count
      }
    }
    // Abstand nicht möglich: nur noch die eben gespielte Gruppe ist übrig.
    chosen ??= pools.find((pool) => pool.items.length > 0)!

    result.push(chosen.items.pop()!)
    lastKey = chosen.key
    remaining--
  }
  return result
}

/**
 * Fügt `added` an zufälligen Stellen in `existing` ein; die Reihenfolge von
 * `existing` bleibt erhalten.
 */
export function insertRandomly<T>(
  existing: readonly T[],
  added: readonly T[],
  random: RandomSource = Math.random,
): T[] {
  const result = existing.slice()
  for (const item of shuffle(added, random)) {
    result.splice(Math.floor(random() * (result.length + 1)), 0, item)
  }
  return result
}
