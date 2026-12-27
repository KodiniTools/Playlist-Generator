<template>
  <div class="tutorial">
    <button type="button" class="btn-hero" aria-haspopup="dialog" @click="openTutorial">
      {{ t('tutorial_button') }}
    </button>

    <UiDialog :open="open" :title="t('tutorial_title')" size="video" @close="open = false">
      <p v-if="failed" class="tutorial-error" role="alert">{{ t('tutorial_error') }}</p>
      <!-- Erst der Klick erzeugt das Element, vorher wird nichts vom Video geladen. -->
      <video
        v-else
        class="tutorial-video"
        :src="TUTORIAL_VIDEO_SRC"
        :aria-label="t('tutorial_title')"
        width="1920"
        height="1080"
        controls
        autoplay
        playsinline
        @error="failed = true"
      >
        <track
          v-if="subtitlesSrc"
          kind="subtitles"
          :src="subtitlesSrc"
          :srclang="currentLanguage"
          :label="t('tutorial_subtitles')"
          default
        />
      </video>
    </UiDialog>
  </div>
</template>

<script setup lang="ts">
  import { computed, ref } from 'vue'
  import { useTranslation } from '../../composables/useTranslation'
  import { TUTORIAL_VIDEO_SRC, tutorialSubtitlesSrc } from '../../utils/tutorialVideo'
  import UiDialog from '../ui/UiDialog.vue'

  /** Button „Tutorial DE/EN“ unter den Funktionskarten; spielt das Video im Dialog ab. */
  const { t, currentLanguage } = useTranslation()

  const open = ref(false)
  const failed = ref(false)
  const subtitlesSrc = computed(() => tutorialSubtitlesSrc(currentLanguage.value))

  function openTutorial() {
    failed.value = false
    open.value = true
  }
</script>

<style scoped>
  /* Der Dialog hängt am body, darum hier statt in kodini-landing-modern.css. */
  .tutorial-video {
    display: block;
    width: 100%;
    height: auto;
    aspect-ratio: 16 / 9;
    border-radius: var(--ds-radius-md);
    background: var(--ds-surface-0);
  }

  .tutorial-error {
    margin: 0;
    color: var(--ds-text);
  }
</style>
