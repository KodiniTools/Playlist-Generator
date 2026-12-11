import { ref, watch, onUnmounted, computed, type Ref } from 'vue'
import { useDurations } from './useDurations'
import { useTrackTags } from './useTrackTags'
import { insertRandomly, spreadShuffle } from '../utils/shuffle'

export type RepeatMode = 'off' | 'all' | 'one'

export interface PlayerTrack {
  index: number
  name: string
  /** Dateiname ohne Endung. */
  title: string
  file: File
}

/** Ein <audio>-Element je Aufruf, kein Singleton. */
export function useAudioPlayer(filesRef: Ref<File[]>) {
  const { setDuration } = useDurations()
  const { getTags } = useTrackTags()
  const audio = new Audio()
  const objectUrls = new Map<string, string>() // file name -> blob URL

  // Player state
  const isPlaying = ref(false)
  const isPaused = ref(false)
  const currentTrackIndex = ref(-1)
  const currentTime = ref(0)
  const duration = ref(0)
  const volume = ref(0.7)
  const isMuted = ref(false)
  // Repeat mode: 'off' (stop at end) | 'all' (loop playlist) | 'one' (loop track)
  const repeatMode = ref<RepeatMode>('off')
  // Zufallswiedergabe: mischt nur die Abspielreihenfolge, die Playliste bleibt.
  const shuffle = ref(false)
  const shuffledFiles = ref<File[]>([])

  // Ordered playlist derived from files
  const playlist = computed<PlayerTrack[]>(() =>
    filesRef.value.map((file, index) => ({
      index,
      name: file.name,
      title: file.name.replace(/\.[^/.]+$/, ''),
      file,
    })),
  )

  /** Abspielreihenfolge: bei Zufall gemischt, sonst wie die Playliste. */
  const queue = computed<PlayerTrack[]>(() => {
    if (!shuffle.value) return playlist.value
    const byFile = new Map(playlist.value.map((track) => [track.file, track]))
    return shuffledFiles.value.flatMap((file) => byFile.get(file) ?? [])
  })

  const artistKey = (file: File) => getTags(file)?.artist?.trim().toLocaleLowerCase() || null

  /** Neue Zufallsfolge; `first` (der laufende Titel) bleibt vorn. */
  const reshuffle = (first?: File) => {
    const rest = filesRef.value.filter((file) => file !== first)
    const mixed = spreadShuffle(rest, artistKey)
    shuffledFiles.value = first ? [first, ...mixed] : mixed
  }

  const toggleShuffle = () => {
    shuffle.value = !shuffle.value
    if (shuffle.value) reshuffle(filesRef.value[currentTrackIndex.value])
    else shuffledFiles.value = []
  }

  /** Position des laufenden Titels in der Abspielreihenfolge (-1 = keiner). */
  const queuePosition = () => {
    const file = filesRef.value[currentTrackIndex.value]
    return file ? queue.value.findIndex((track) => track.file === file) : -1
  }

  const currentTrack = computed<PlayerTrack | null>(() => {
    if (currentTrackIndex.value >= 0 && currentTrackIndex.value < playlist.value.length) {
      return playlist.value[currentTrackIndex.value] ?? null
    }
    return null
  })

  // Create or retrieve object URL for a file
  const getObjectUrl = (file: File): string => {
    const key = file.name + '_' + file.size + '_' + file.lastModified
    let url = objectUrls.get(key)
    if (!url) {
      url = URL.createObjectURL(file)
      objectUrls.set(key, url)
    }
    return url
  }

  // Clean up all object URLs
  const revokeAllUrls = () => {
    objectUrls.forEach((url) => URL.revokeObjectURL(url))
    objectUrls.clear()
  }

  // Load and play a track by index
  const loadTrack = (index: number): boolean => {
    const file = index >= 0 ? filesRef.value[index] : undefined
    if (!file) return false
    const url = getObjectUrl(file)

    audio.src = url
    audio.load()
    currentTrackIndex.value = index
    currentTime.value = 0
    duration.value = 0
    return true
  }

  /** Ohne Index: aktuellen Titel fortsetzen, sonst den ersten laden. */
  const play = (index?: number) => {
    if (typeof index === 'number') {
      if (!loadTrack(index)) return
    } else if (currentTrackIndex.value === -1 && filesRef.value.length > 0) {
      if (!loadTrack(queue.value[0]?.index ?? 0)) return
    }

    audio
      .play()
      .then(() => {
        isPlaying.value = true
        isPaused.value = false
      })
      .catch((err) => {
        console.error('Playback failed:', err)
      })
  }

  const pause = () => {
    audio.pause()
    isPlaying.value = false
    isPaused.value = true
  }

  const stop = () => {
    audio.pause()
    audio.currentTime = 0
    isPlaying.value = false
    isPaused.value = false
    currentTime.value = 0
  }

  const togglePlay = () => {
    if (isPlaying.value) {
      pause()
    } else {
      play()
    }
  }

  const next = () => {
    if (filesRef.value.length === 0) return
    const position = queuePosition()
    if (shuffle.value && position >= queue.value.length - 1) {
      // Neue Runde: neu mischen, damit nicht dieselbe Folge wiederkommt. Der eben
      // gespielte Titel kommt dabei nicht direkt noch einmal (wenn es andere gibt).
      const last = filesRef.value[currentTrackIndex.value]
      reshuffle()
      const order = shuffledFiles.value
      if (order.length > 1 && order[0] === last) order.push(order.shift()!)
    }
    const target = queue.value[(position + 1) % queue.value.length]
    if (target) play(target.index)
  }

  const previous = () => {
    if (filesRef.value.length === 0) return
    // If more than 3 seconds in, restart current track
    if (currentTime.value > 3) {
      audio.currentTime = 0
      return
    }
    const position = queuePosition()
    const target = queue.value[position <= 0 ? queue.value.length - 1 : position - 1]
    if (target) play(target.index)
  }

  // Cycle the repeat mode: off → all → one → off
  const cycleRepeatMode = () => {
    repeatMode.value =
      repeatMode.value === 'off' ? 'all' : repeatMode.value === 'all' ? 'one' : 'off'
  }

  const seek = (time: number) => {
    if (duration.value > 0) {
      audio.currentTime = time
      currentTime.value = time
    }
  }

  const setVolume = (val: number) => {
    volume.value = Math.max(0, Math.min(1, val))
    audio.volume = volume.value
    if (volume.value > 0) {
      isMuted.value = false
    }
  }

  const toggleMute = () => {
    isMuted.value = !isMuted.value
    audio.muted = isMuted.value
  }

  // Audio event listeners
  audio.addEventListener('timeupdate', () => {
    currentTime.value = audio.currentTime
  })

  audio.addEventListener('loadedmetadata', () => {
    duration.value = audio.duration
    // Persist real duration for the currently loaded file
    const file = filesRef.value[currentTrackIndex.value]
    if (currentTrackIndex.value >= 0 && file) {
      setDuration(file.name, audio.duration)
    }
  })

  audio.addEventListener('durationchange', () => {
    if (audio.duration && isFinite(audio.duration)) {
      duration.value = audio.duration
    }
  })

  audio.addEventListener('ended', () => {
    // Repeat current track: replay it from the start.
    if (repeatMode.value === 'one') {
      play(currentTrackIndex.value)
      return
    }
    // No repeat: stop when the last track finishes instead of wrapping around.
    const isLastTrack = queuePosition() >= queue.value.length - 1
    if (isLastTrack && repeatMode.value === 'off') {
      stop()
      return
    }
    // 'all', or any non-final track: advance (next() wraps past the end).
    next()
  })

  audio.addEventListener('error', () => {
    isPlaying.value = false
    isPaused.value = false
  })

  // Set initial volume
  audio.volume = volume.value

  // Watch for file list changes to keep player in sync
  // When files are reordered, find the currently playing track in the new order
  let currentPlayingFileName: string | null = null

  watch(
    () => filesRef.value,
    (newFiles) => {
      if (currentTrackIndex.value >= 0 && currentPlayingFileName) {
        // Find the track in the new order
        const newIndex = newFiles.findIndex((f) => f.name === currentPlayingFileName)
        if (newIndex >= 0) {
          // Track still exists, update index without interrupting playback
          currentTrackIndex.value = newIndex
        } else {
          // Track was removed, stop playback
          stop()
          currentTrackIndex.value = -1
          currentPlayingFileName = null
        }
      }

      // Zufallsfolge mitführen: entfernte Titel raus, neue an zufälligen Stellen.
      if (shuffle.value) {
        const present = new Set(newFiles)
        const kept = shuffledFiles.value.filter((file) => present.has(file))
        const keptSet = new Set(kept)
        const added = newFiles.filter((file) => !keptSet.has(file))
        if (added.length > 0 || kept.length !== shuffledFiles.value.length) {
          shuffledFiles.value = insertRandomly(kept, added)
        }
      }

      // If all files were cleared, reset player
      if (newFiles.length === 0) {
        stop()
        currentTrackIndex.value = -1
        currentPlayingFileName = null
        revokeAllUrls()
      }
    },
    { deep: true },
  )

  // Track the currently playing file name for sync purposes
  watch(currentTrackIndex, (index) => {
    const file = index >= 0 ? filesRef.value[index] : undefined
    if (file) {
      currentPlayingFileName = file.name
    } else {
      currentPlayingFileName = null
    }
  })

  // Format time helper
  const formatTime = (seconds: number): string => {
    if (!seconds || !isFinite(seconds)) return '0:00'
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  // Cleanup on unmount
  onUnmounted(() => {
    audio.pause()
    audio.src = ''
    revokeAllUrls()
  })

  return {
    // State
    isPlaying,
    isPaused,
    currentTrackIndex,
    currentTrack,
    currentTime,
    duration,
    volume,
    isMuted,
    repeatMode,
    shuffle,
    playlist,
    queue,
    // Methods
    play,
    cue: loadTrack,
    cycleRepeatMode,
    toggleShuffle,
    pause,
    stop,
    togglePlay,
    next,
    previous,
    seek,
    setVolume,
    toggleMute,
    formatTime,
  }
}
