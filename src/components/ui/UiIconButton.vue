<template>
  <button
    :type="type"
    :class="[
      'ui-icon-button',
      `ui-icon-button--${variant}`,
      `ui-icon-button--${size}`,
      { 'ui-icon-button--round': round, 'ui-icon-button--pressed': pressed === true },
    ]"
    :aria-label="label"
    :title="label"
    :aria-pressed="pressed === undefined ? undefined : pressed"
    :disabled="disabled"
  >
    <slot />
  </button>
</template>

<script setup lang="ts">
  import type { ButtonType, ControlSize, IconButtonVariant } from './types'

  /**
   * Quadratischer Button nur mit Icon. `label` ist Pflicht und wird zu aria-label
   * und title. `pressed` macht ihn zum Umschalter mit aria-pressed.
   */
  withDefaults(
    defineProps<{
      label: string
      variant?: IconButtonVariant
      size?: ControlSize
      round?: boolean
      pressed?: boolean
      disabled?: boolean
      type?: ButtonType
    }>(),
    {
      variant: 'ghost',
      size: 'md',
      round: false,
      pressed: undefined,
      disabled: false,
      type: 'button',
    },
  )
</script>

<style scoped>
  .ui-icon-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: var(--ds-control-md);
    height: var(--ds-control-md);
    padding: 0;
    border: var(--ds-border-width) solid transparent;
    border-radius: var(--ds-radius-md);
    background: transparent;
    color: var(--ds-text-2);
    font-family: inherit;
    cursor: pointer;
    flex-shrink: 0;
    transition:
      background-color var(--ds-duration) var(--ds-ease),
      border-color var(--ds-duration) var(--ds-ease),
      color var(--ds-duration) var(--ds-ease);
  }

  .ui-icon-button :deep(svg) {
    width: var(--ds-icon-md);
    height: var(--ds-icon-md);
  }

  .ui-icon-button:focus-visible {
    outline: none;
    box-shadow: var(--ds-focus-ring);
  }

  .ui-icon-button:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  .ui-icon-button--ghost:hover:not(:disabled) {
    background: var(--ds-surface-2);
    color: var(--ds-text);
  }

  .ui-icon-button--secondary {
    background: var(--ds-surface-2);
    border-color: var(--ds-border-strong);
    color: var(--ds-text);
  }

  .ui-icon-button--secondary:hover:not(:disabled) {
    background: var(--ds-surface-3);
  }

  /* Hellgold (Tokens --ds-btn-gold-* in tokens-v2.css): dunkel mit Schrift #2a1a04,
     hell mit weißer Schrift, 1-px-Kontur und Rahmen #7a5218. */
  .ui-icon-button--primary {
    border-color: var(--ds-btn-gold-border);
    background-color: var(--ds-btn-gold);
    background-image: var(--ds-btn-gold-bg);
    color: var(--ds-btn-gold-text);
    text-shadow: var(--ds-btn-gold-contour);
  }

  .ui-icon-button--primary :deep(svg) {
    filter: var(--ds-btn-gold-icon-contour);
  }

  .ui-icon-button--primary:hover:not(:disabled) {
    background-color: var(--ds-btn-gold-hover);
    background-image: var(--ds-btn-gold-bg-hover);
  }

  .ui-icon-button--primary:active:not(:disabled) {
    background-color: var(--ds-btn-gold-active);
    background-image: var(--ds-btn-gold-bg-active);
  }

  .ui-icon-button--primary:focus-visible {
    outline: 3px solid var(--ds-btn-gold-focus);
    outline-offset: 3px;
    box-shadow: none;
  }

  .ui-icon-button--primary:disabled {
    border-style: dashed;
    border-color: var(--ds-btn-gold-disabled-border);
    background-color: var(--ds-btn-gold-disabled-bg);
    background-image: none;
    color: var(--ds-btn-gold-disabled-text);
    text-shadow: none;
    opacity: 1;
  }

  .ui-icon-button--primary:disabled :deep(svg) {
    filter: none;
  }

  /* Touch: Ziel mindestens 44 px */
  @media (pointer: coarse) {
    .ui-icon-button--primary {
      min-width: 44px;
      min-height: 44px;
    }
  }

  /* Windows-Kontrastmodus: Systemfarben, Kontur aus, Rahmen sichtbar */
  @media (forced-colors: active) {
    .ui-icon-button--primary {
      border-color: ButtonText;
      text-shadow: none;
    }

    .ui-icon-button--primary :deep(svg) {
      filter: none;
    }
  }

  .ui-icon-button--sm {
    width: var(--ds-control-sm);
    height: var(--ds-control-sm);
    border-radius: var(--ds-radius-sm);
  }

  .ui-icon-button--sm :deep(svg) {
    width: var(--ds-icon-sm);
    height: var(--ds-icon-sm);
  }

  .ui-icon-button--round {
    border-radius: var(--ds-radius-full);
  }

  .ui-icon-button--pressed {
    border-color: var(--ds-accent);
    color: var(--ds-accent);
  }
</style>
