/**
 * Tutorial-Video der Landingpage. Es liegt außerhalb des Repos direkt auf dem
 * Webserver (/var/www/kodinitools.com/videos/), nicht im Build: rund 127 MB.
 * Es gibt eine Videodatei für beide Sprachen; Englisch bekommt Untertitel dazu.
 */

export const TUTORIAL_VIDEO_SRC = '/videos/playlist-generator.mp4'

/** Untertitel (WebVTT) je Sprache; ohne Eintrag läuft das Video ohne Untertitel. */
const TUTORIAL_SUBTITLES: Readonly<Record<string, string>> = {
  en: '/videos/playlist-generator.en.vtt',
}

export function tutorialSubtitlesSrc(language: string): string | undefined {
  return TUTORIAL_SUBTITLES[language]
}
