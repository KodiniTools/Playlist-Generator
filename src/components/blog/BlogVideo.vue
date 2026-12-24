<template>
  <figure class="blog-video">
    <div class="blog-video__frame" :data-youtube-id="youtubeId">
      <iframe
        v-if="playing"
        ref="player"
        v-bind="isolationAttrs"
        :src="`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&rel=0`"
        :title="title"
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        referrerpolicy="strict-origin-when-cross-origin"
        allowfullscreen
      ></iframe>
      <a
        v-else
        class="blog-video__poster"
        :href="youtubeUrl"
        target="_blank"
        rel="noopener"
        :aria-label="playLabel"
        @click="play"
      >
        <img :src="poster" :alt="posterAlt" width="1280" height="720" loading="lazy" />
        <span class="blog-video__play" aria-hidden="true">
          <svg width="22" height="26" viewBox="0 0 22 26" fill="currentColor">
            <path d="M0 0 22 13 0 26z" />
          </svg>
        </span>
      </a>
    </div>
    <figcaption>
      <slot />
      <a :href="youtubeUrl" target="_blank" rel="noopener">{{ linkLabel }}</a
      >.
    </figcaption>
  </figure>
</template>

<script setup lang="ts">
  import { computed, nextTick, ref } from 'vue'
  import { IS_DESKTOP } from '../../utils/desktop'

  /**
   * YouTube-Video als Klick-Vorschau (gleiches Muster wie die Blogbeiträge auf
   * kodinitools.com): Vor dem Klick geht keine Anfrage an YouTube. In der
   * Desktop-App bleibt es beim Link, das Video öffnet dort im Standardbrowser.
   *
   * Der Server liefert das Tool mit `Cross-Origin-Embedder-Policy: require-corp`.
   * Damit sperrt der Browser fremde iframes, außer sie sind `credentialless`
   * (Chrome, Edge). Browser ohne dieses Attribut öffnen das Video bei YouTube.
   */
  const props = defineProps<{
    youtubeId: string
    /** Titel des Players (iframe title). */
    title: string
    poster: string
    posterAlt: string
    playLabel: string
    linkLabel: string
  }>()

  const youtubeUrl = computed(() => `https://youtu.be/${props.youtubeId}`)
  const playing = ref(false)
  const player = ref<HTMLIFrameElement | null>(null)

  const isolated = window.crossOriginIsolated === true
  const canEmbed = !isolated || 'credentialless' in HTMLIFrameElement.prototype
  const isolationAttrs = isolated ? { credentialless: '' } : {}

  async function play(event: MouseEvent) {
    // Strg-/Cmd-/Umschalt-Klick öffnet wie bei jedem Link einen neuen Tab
    if (IS_DESKTOP || !canEmbed || event.ctrlKey || event.metaKey || event.shiftKey) return
    event.preventDefault()
    playing.value = true
    await nextTick()
    player.value?.focus()
  }
</script>

<style scoped>
  .blog-video {
    margin: 0 0 var(--ds-space-10);
  }

  .blog-video__frame {
    position: relative;
    aspect-ratio: 16 / 9;
    overflow: hidden;
    border: var(--ds-border-width) solid var(--ds-border);
    border-radius: var(--ds-radius-lg);
    background: var(--ds-surface-1);
  }

  .blog-video__frame iframe,
  .blog-video__poster,
  .blog-video__poster img {
    position: absolute;
    inset: 0;
    display: block;
    width: 100%;
    height: 100%;
    border: 0;
  }

  .blog-video__poster img {
    object-fit: cover;
  }

  .blog-video__play {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 72px;
    height: 72px;
    margin: auto;
    border: var(--ds-border-width) solid var(--ds-btn-gold-border);
    border-radius: var(--ds-radius-full);
    background-color: var(--ds-btn-gold);
    background-image: var(--ds-btn-gold-bg);
    color: var(--ds-btn-gold-text);
    transition: transform var(--ds-duration) var(--ds-ease);
  }

  .blog-video__play svg {
    margin-left: var(--ds-space-1);
    filter: var(--ds-btn-gold-icon-contour);
  }

  .blog-video__poster:hover .blog-video__play,
  .blog-video__poster:focus-visible .blog-video__play {
    transform: scale(1.08);
  }

  .blog-video__poster:focus-visible {
    outline: 3px solid var(--ds-btn-gold-focus);
    outline-offset: -3px;
  }

  .blog-video figcaption {
    margin-top: var(--ds-space-3);
    font-size: var(--ds-text-sm);
    line-height: var(--ds-leading);
    color: var(--ds-text-2);
    text-align: center;
  }

  .blog-video figcaption a {
    color: var(--ds-link);
    text-decoration: underline;
  }
</style>
