<template>
  <section id="features" class="features">
    <div class="container">
      <h2 class="section-title">{{ t('details_title') }}</h2>
      <!-- Bewusst ohne Symbole (Kodini 2026-12-21): nur Titel und Text. -->
      <div class="features-grid">
        <div v-for="detail in DETAILS" :key="detail.titleKey" class="feature-card">
          <h3>{{ t(detail.titleKey) }}</h3>
          <p>{{ t(detail.descKey) }}</p>
        </div>
      </div>
      <!-- Desktop-App: /videos/ gibt es nur auf dem Webserver. -->
      <LandingTutorial v-if="!IS_DESKTOP" />
    </div>
  </section>
</template>

<script setup lang="ts">
  import { useTranslation, type TranslationKey } from '../../composables/useTranslation'
  import { IS_DESKTOP } from '../../utils/desktop'
  import LandingTutorial from './LandingTutorial.vue'

  const { t } = useTranslation()

  const DETAILS: ReadonlyArray<{ titleKey: TranslationKey; descKey: TranslationKey }> = [
    { titleKey: 'detail1_title', descKey: 'detail1_desc' },
    { titleKey: 'detail2_title', descKey: 'detail2_desc' },
    { titleKey: 'detail3_title', descKey: 'detail3_desc' },
    { titleKey: 'detail4_title', descKey: 'detail4_desc' },
    { titleKey: 'detail5_title', descKey: 'detail5_desc' },
    { titleKey: 'detail6_title', descKey: 'detail6_desc' },
  ]
</script>
