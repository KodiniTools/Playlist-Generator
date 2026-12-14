<template>
  <component
    :is="tag"
    v-bind="rootProps"
    :class="[
      'ui-button',
      `ui-button--${variant}`,
      `ui-button--${size}`,
      { 'ui-button--block': block },
    ]"
  >
    <span v-if="$slots.icon" class="ui-button__icon" aria-hidden="true">
      <slot name="icon" />
    </span>
    <slot />
  </component>
</template>

<script setup lang="ts">
  import { computed } from 'vue'
  import { RouterLink } from 'vue-router'
  import type { RouteLocationRaw } from 'vue-router'
  import type { ButtonSize, ButtonType, ButtonVariant } from './types'

  /**
   * Textbutton in vier Varianten. Primär ist die einzige Vollfläche in Gold,
   * alle anderen sind flach. Click-Listener fallen auf das native Element durch.
   * Mit `to` rendert er als RouterLink, mit `href` als gewöhnlicher Link,
   * jeweils im selben Look (target, rel usw. als Attribute).
   */
  const props = withDefaults(
    defineProps<{
      variant?: ButtonVariant
      size?: ButtonSize
      type?: ButtonType
      disabled?: boolean
      block?: boolean
      href?: string
      to?: RouteLocationRaw
    }>(),
    { variant: 'secondary', size: 'md', type: 'button', disabled: false, block: false },
  )

  const tag = computed(() => (props.to ? RouterLink : props.href ? 'a' : 'button'))

  /** Nur die Attribute des jeweiligen Elements, damit kein `href: undefined` den RouterLink stört. */
  const rootProps = computed(() => {
    if (props.to) return { to: props.to }
    if (props.href) return { href: props.href }
    return { type: props.type, disabled: props.disabled }
  })
</script>

<style scoped>
  .ui-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--ds-space-2);
    height: var(--ds-control-md);
    padding: 0 var(--ds-space-4);
    border: var(--ds-border-width) solid transparent;
    border-radius: var(--ds-radius-md);
    background: var(--ds-surface-2);
    color: var(--ds-text);
    font: inherit;
    font-size: var(--ds-text-md);
    font-weight: var(--ds-weight-medium);
    line-height: 1;
    white-space: nowrap;
    cursor: pointer;
    transition:
      background-color var(--ds-duration) var(--ds-ease),
      border-color var(--ds-duration) var(--ds-ease),
      color var(--ds-duration) var(--ds-ease);
  }

  a.ui-button {
    text-decoration: none;
  }

  .ui-button:focus-visible {
    outline: none;
    box-shadow: var(--ds-focus-ring);
  }

  .ui-button:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  .ui-button--primary {
    font-weight: var(--ds-weight-semibold);
  }

  /* Hellgold (Tokens --ds-btn-gold-* in tokens-v2.css): dunkel mit Schrift #2a1a04,
     hell mit weißer Schrift, 1-px-Kontur und Rahmen #7a5218. */
  .ui-button--primary {
    border-color: var(--ds-btn-gold-border);
    background-color: var(--ds-btn-gold);
    background-image: var(--ds-btn-gold-bg);
    color: var(--ds-btn-gold-text);
    text-shadow: var(--ds-btn-gold-contour);
  }

  .ui-button--primary :deep(svg) {
    filter: var(--ds-btn-gold-icon-contour);
  }

  .ui-button--primary:hover:not(:disabled) {
    background-color: var(--ds-btn-gold-hover);
    background-image: var(--ds-btn-gold-bg-hover);
  }

  .ui-button--primary:active:not(:disabled) {
    background-color: var(--ds-btn-gold-active);
    background-image: var(--ds-btn-gold-bg-active);
  }

  .ui-button--primary:focus-visible {
    outline: 3px solid var(--ds-btn-gold-focus);
    outline-offset: 3px;
    box-shadow: none;
  }

  .ui-button--primary:disabled {
    border-style: dashed;
    border-color: var(--ds-btn-gold-disabled-border);
    background-color: var(--ds-btn-gold-disabled-bg);
    background-image: none;
    color: var(--ds-btn-gold-disabled-text);
    text-shadow: none;
    opacity: 1;
  }

  .ui-button--primary:disabled :deep(svg) {
    filter: none;
  }

  /* Touch: Ziel mindestens 44 px */
  @media (pointer: coarse) {
    .ui-button--primary {
      min-height: 44px;
    }
  }

  /* Windows-Kontrastmodus: Systemfarben, Kontur aus, Rahmen sichtbar */
  @media (forced-colors: active) {
    .ui-button--primary {
      border-color: ButtonText;
      text-shadow: none;
    }

    .ui-button--primary :deep(svg) {
      filter: none;
    }
  }

  .ui-button--secondary {
    border-color: var(--ds-border-strong);
  }

  .ui-button--secondary:hover:not(:disabled) {
    background: var(--ds-surface-3);
  }

  .ui-button--ghost {
    background: transparent;
    color: var(--ds-text-2);
  }

  .ui-button--ghost:hover:not(:disabled) {
    background: var(--ds-surface-2);
    color: var(--ds-text);
  }

  .ui-button--danger {
    background: transparent;
    color: var(--ds-danger);
  }

  .ui-button--danger:hover:not(:disabled) {
    background: var(--ds-surface-2);
  }

  .ui-button--sm {
    height: var(--ds-control-sm);
    padding: 0 var(--ds-space-3);
    border-radius: var(--ds-radius-sm);
    font-size: var(--ds-text-sm);
  }

  .ui-button--lg {
    height: var(--ds-control-lg);
    padding: 0 var(--ds-space-5);
    font-size: var(--ds-text-lg);
  }

  .ui-button--block {
    width: 100%;
  }

  .ui-button__icon {
    display: inline-flex;
    width: var(--ds-icon-sm);
    height: var(--ds-icon-sm);
    flex-shrink: 0;
  }

  .ui-button__icon :deep(svg) {
    width: 100%;
    height: 100%;
  }
</style>
