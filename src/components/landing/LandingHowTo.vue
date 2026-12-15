<template>
  <section id="how-it-works" class="howto" aria-labelledby="howto-title">
    <div class="container">
      <h2 id="howto-title" class="section-title">{{ t('howto_title') }}</h2>
      <ol class="howto-steps">
        <li v-for="(step, index) in STEPS" :key="step.titleKey" class="howto-step">
          <span class="howto-number" aria-hidden="true">{{ index + 1 }}</span>
          <h3>{{ t(step.titleKey) }}</h3>
          <p>{{ t(step.descKey) }}</p>
        </li>
      </ol>
    </div>
  </section>
</template>

<script setup lang="ts">
  import { useTranslation, type TranslationKey } from '../../composables/useTranslation'

  /** Kurzer Ablauf in drei Schritten zwischen Hero und Funktionsliste. */
  const { t } = useTranslation()

  const STEPS: ReadonlyArray<{ titleKey: TranslationKey; descKey: TranslationKey }> = [
    { titleKey: 'howto_step1_title', descKey: 'howto_step1_desc' },
    { titleKey: 'howto_step2_title', descKey: 'howto_step2_desc' },
    { titleKey: 'howto_step3_title', descKey: 'howto_step3_desc' },
  ]
</script>
