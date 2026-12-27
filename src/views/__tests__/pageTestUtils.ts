import type { Component } from 'vue'
import { mount } from '@vue/test-utils'

/** RouterLink-Ersatz ohne Router-Instanz: rendert einen Anker mit dem Ziel als href. */
export const RouterLinkStub = {
  props: ['to'],
  template: '<a :href="to"><slot /></a>',
}

/** `stubs`: zusätzliche Stubs, z. B. `{ teleport: true }`, um Dialoge im Wrapper zu finden. */
export function mountPage(page: Component, stubs: Record<string, boolean> = {}) {
  return mount(page, { global: { stubs: { RouterLink: RouterLinkStub, ...stubs } } })
}

/** Erwartete Reihenfolge der Seitenlinks im AppHeader. */
export const PAGE_LINKS = ['/', '/app', '/faq', '/blog', '/download']
