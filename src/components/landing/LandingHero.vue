<template>
  <section class="hero">
    <div class="container">
      <div class="hero-content">
        <h1 class="hero-title">
          {{ titleHead }} <span class="hero-title-accent">{{ titleLast }}</span>
        </h1>
        <p class="hero-subtitle">{{ t('hero_subtitle') }}</p>
        <p class="hero-description">{{ t('hero_description') }}</p>
        <RouterLink to="/app" class="btn-hero">{{ t('hero_cta') }} →</RouterLink>
      </div>
      <figure class="hero-media">
        <video
          :key="heroVideoSrc"
          ref="video"
          :src="heroVideoSrc"
          :poster="heroImageSrc"
          :aria-label="t('hero_image_alt')"
          :width="LANDING_IMAGE_WIDTH"
          :height="LANDING_IMAGE_HEIGHT"
          class="hero-video"
          role="img"
          muted
          loop
          playsinline
          preload="metadata"
        ></video>
      </figure>
    </div>
  </section>
</template>

<script setup lang="ts">
  import { computed, nextTick, onMounted, ref, watch } from 'vue'
  import { RouterLink } from 'vue-router'
  import { useTranslation } from '../../composables/useTranslation'
  import {
    LANDING_IMAGE_HEIGHT,
    LANDING_IMAGE_WIDTH,
    landingImageSrc,
    landingVideoSrc,
  } from '../../utils/landingImage'

  const { t, currentLanguage } = useTranslation()

  /** Titel in zwei Farben: alles vor dem letzten Wort in Gold, das letzte Wort in Logo-Blau. */
  const titleSplit = computed(() => {
    const title = t.value('hero_h1')
    const cut = title.lastIndexOf(' ')
    return cut === -1
      ? { head: '', last: title }
      : { head: title.slice(0, cut), last: title.slice(cut + 1) }
  })
  const titleHead = computed(() => titleSplit.value.head)
  const titleLast = computed(() => titleSplit.value.last)

  /** Hero-Bild folgt der UI-Sprache (DE/EN). */
  const heroImageSrc = computed(() =>
    landingImageSrc(currentLanguage.value, import.meta.env.BASE_URL),
  )
  const heroVideoSrc = computed(() =>
    landingVideoSrc(currentLanguage.value, import.meta.env.BASE_URL),
  )

  /** Stummes Video als Schleife; bei reduzierter Bewegung bleibt das Poster stehen. */
  const video = ref<HTMLVideoElement | null>(null)
  function play() {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    // Autoplay kann der Browser verweigern; das Poster bleibt dann einfach stehen.
    video.value?.play()?.catch(() => {})
  }
  onMounted(play)
  // Sprachwechsel erzeugt ein neues Video-Element (:key): neu starten
  watch(heroVideoSrc, () => nextTick(play))
</script>
