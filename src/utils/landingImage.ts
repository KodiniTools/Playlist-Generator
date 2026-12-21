/** Intrinsische Bildmaße (px); verhindern Layout-Shift beim Laden. */
export const LANDING_IMAGE_WIDTH = 1280
export const LANDING_IMAGE_HEIGHT = 720

function landingAsset(lang: string, baseUrl: string, ext: 'webp' | 'mp4'): string {
  const base = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`
  return `${base}playlist-generator-landingpage-${lang === 'en' ? 'en' : 'de'}.${ext}`
}

/**
 * URL des Landingpage-Posters der Sprache (Dateien in `public/`).
 * `baseUrl` ist die Vite-Basis, mit oder ohne Schrägstrich am Ende.
 */
export function landingImageSrc(lang: string, baseUrl: string): string {
  return landingAsset(lang, baseUrl, 'webp')
}

/** URL des Landingpage-Videos der Sprache (Dateien in `public/`). */
export function landingVideoSrc(lang: string, baseUrl: string): string {
  return landingAsset(lang, baseUrl, 'mp4')
}
