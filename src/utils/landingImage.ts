// Poster und Video werden über Vite importiert: Im Build bekommen sie Namen mit
// Inhalts-Hash unter /assets/. Ein neues Video oder Poster hat damit automatisch
// eine neue URL, und kein Browser- oder Service-Worker-Cache liefert die alte Datei.
import posterDe from '../assets/landing/playlist-generator-landingpage-de.webp'
import posterEn from '../assets/landing/playlist-generator-landingpage-en.webp'
import videoDe from '../assets/landing/playlist-generator-landingpage-de.mp4'
import videoEn from '../assets/landing/playlist-generator-landingpage-en.mp4'

/** Intrinsische Bildmaße (px); verhindern Layout-Shift beim Laden. */
export const LANDING_IMAGE_WIDTH = 1280
export const LANDING_IMAGE_HEIGHT = 720

/** URL des Landingpage-Posters der Sprache (DE als Standard). */
export function landingImageSrc(lang: string): string {
  return lang === 'en' ? posterEn : posterDe
}

/** URL des Landingpage-Videos der Sprache (DE als Standard). */
export function landingVideoSrc(lang: string): string {
  return lang === 'en' ? videoEn : videoDe
}
