<template>
  <UiPanel class="playlist-preview" :title="t('preview_title')">
    <template #actions>
      <UiSelect
        id="outputFormat"
        :model-value="localFormat"
        :options="formats"
        :label="t('label_format')"
        inline
        @update:model-value="setFormat"
      />
    </template>

    <div class="playlist-preview__body">
      <details class="playlist-preview__notes">
        <summary class="playlist-preview__notes-summary">{{ t('preview_notes') }}</summary>
        <div class="playlist-preview__notes-body">
          <p class="playlist-preview__format-desc" aria-live="polite">
            {{ t(`format_desc_${localFormat}`) }}
          </p>
          <UiCallout v-if="pathNotice" type="info">{{ t(pathNotice) }}</UiCallout>
        </div>
      </details>

      <div v-if="usesPaths" class="tw:flex tw:flex-wrap tw:items-end tw:gap-4">
        <div class="tw:flex tw:flex-col tw:gap-1">
          <span class="tw:text-sm tw:font-medium tw:text-text-2" aria-hidden="true">
            {{ t('label_path_mode') }}
          </span>
          <UiSegmentedControl
            :model-value="pathMode"
            :options="pathModes"
            :label="t('label_path_mode')"
            size="sm"
            @update:model-value="(value) => emit('update:pathMode', value as PathMode)"
          />
        </div>
        <UiTextField
          class="tw:min-w-0 tw:flex-1 tw:basis-64"
          :model-value="basePath"
          :label="t('label_base_path')"
          :placeholder="t('placeholder_base_path')"
          spellcheck="false"
          autocomplete="off"
          @update:model-value="(value) => emit('update:basePath', value)"
        />
      </div>

      <div
        :class="['playlist-preview__code', { 'playlist-preview__code--zoomable': hasContent }]"
        @click="openFull"
      >
        <div class="playlist-preview__code-header">
          <span class="playlist-preview__file-name">{{ fileName }}</span>
          <span v-if="hasContent" class="playlist-preview__line-count">
            {{ lineCount }} {{ t('lines') }}
          </span>
          <UiIconButton
            v-if="hasContent"
            size="sm"
            :label="t('preview_enlarge')"
            aria-haspopup="dialog"
            data-action="preview-enlarge"
            @click.stop="fullOpen = true"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <polyline points="15 3 21 3 21 9" />
              <polyline points="9 21 3 21 3 15" />
              <line x1="21" y1="3" x2="14" y2="10" />
              <line x1="3" y1="21" x2="10" y2="14" />
            </svg>
          </UiIconButton>
        </div>

        <ol v-if="hasContent" class="playlist-preview__lines">
          <li v-for="(line, index) in lines" :key="index" class="playlist-preview__line">
            <span class="playlist-preview__line-number" aria-hidden="true">{{ index + 1 }}</span>
            <span
              :class="[
                'playlist-preview__line-text',
                { 'playlist-preview__line-text--directive': isDirective(line) },
              ]"
              >{{ line }}</span
            >
          </li>
        </ol>
        <UiEmptyState
          v-else
          class="playlist-preview__empty"
          :title="t('preview_empty_title')"
          :text="t('placeholder_output')"
        >
          <template #icon>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
            </svg>
          </template>
        </UiEmptyState>
      </div>

      <div class="playlist-preview__actions">
        <UiIconButton
          v-if="canShare"
          variant="secondary"
          :label="t('button_share')"
          :disabled="!hasContent"
          data-action="share"
          @click="handleShare"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.75"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <circle cx="18" cy="5" r="3" />
            <circle cx="6" cy="12" r="3" />
            <circle cx="18" cy="19" r="3" />
            <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
            <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
          </svg>
        </UiIconButton>
        <UiIconButton
          variant="secondary"
          :label="t('button_copy')"
          :title="t('shortcut_copy')"
          :disabled="!hasContent"
          data-action="copy"
          @click="handleCopy"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.75"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
          </svg>
        </UiIconButton>
        <UiButton
          variant="secondary"
          :disabled="!hasContent"
          data-action="share-image"
          @click="shareImageOpen = true"
        >
          <template #icon>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.75"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <polyline points="21 15 16 10 5 21" />
            </svg>
          </template>
          {{ t('button_share_image') }}
        </UiButton>
        <UiButton variant="primary" :title="t('shortcut_save')" @click="handleSave">
          <template #icon>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
          </template>
          {{ t('button_save') }}
        </UiButton>
      </div>
    </div>
    <ShareImageDialog :open="shareImageOpen" @close="shareImageOpen = false" />
    <UiDialog size="lg" :open="fullOpen" :title="fileName" @close="fullOpen = false">
      <ol class="playlist-preview__lines playlist-preview__lines--full" data-test="preview-full">
        <li v-for="(line, index) in lines" :key="index" class="playlist-preview__line">
          <span class="playlist-preview__line-number" aria-hidden="true">{{ index + 1 }}</span>
          <span
            :class="[
              'playlist-preview__line-text',
              { 'playlist-preview__line-text--directive': isDirective(line) },
            ]"
            >{{ line }}</span
          >
        </li>
      </ol>
    </UiDialog>
  </UiPanel>
</template>

<script setup lang="ts">
  import { computed, ref, watch } from 'vue'
  import ShareImageDialog from './ShareImageDialog.vue'
  import {
    UiButton,
    UiCallout,
    UiDialog,
    UiEmptyState,
    UiIconButton,
    UiPanel,
    UiSegmentedControl,
    UiSelect,
    UiTextField,
  } from './ui'
  import type { SegmentedOption, SelectOption } from './ui'
  import type { OutputFormat, PathMode } from '../composables/usePlaylist'
  import { fileExtensionOf } from '../utils/playlistFormats'
  import { FORMAT_MIME } from '../utils/textEditorHandoff'
  import { useToast } from '../composables/useToast'
  import { useTranslation } from '../composables/useTranslation'

  /**
   * Rechtes Panel der App-Seite: Format wählen, Vorschau mit Zeilennummern,
   * Kopieren und Speichern. Die Schnittstelle zur AppPage ist unverändert;
   * `playlistName` ist optional und bestimmt nur den angezeigten Dateinamen.
   */
  const props = withDefaults(
    defineProps<{
      outputFormat?: OutputFormat
      playlistContent?: string
      playlistName?: string
      pathMode?: PathMode
      basePath?: string
    }>(),
    { outputFormat: 'm3u', playlistContent: '', playlistName: '', pathMode: 'name', basePath: '' },
  )

  const emit = defineEmits<{
    'update:outputFormat': [format: OutputFormat]
    'update:pathMode': [mode: PathMode]
    'update:basePath': [base: string]
    save: []
    /** Nach erfolgreichem Kopieren; die AppPage bietet daraufhin den Texteditor an. */
    copied: []
  }>()

  const { t } = useTranslation()
  const toast = useToast()

  const formats = computed<SelectOption[]>(() => [
    { value: 'm3u', label: 'M3U' },
    { value: 'm3u8', label: 'M3U8' },
    { value: 'pls', label: 'PLS' },
    { value: 'txt', label: 'TXT' },
    { value: 'cue', label: 'CUE' },
    { value: 'csv', label: 'CSV' },
    { value: 'xspf', label: 'XSPF' },
    { value: 'json', label: 'JSON' },
    { value: 'youtube', label: t.value('format_youtube') },
    { value: 'markdown', label: t.value('format_markdown') },
    { value: 'bbcode', label: t.value('format_bbcode') },
  ])

  // Formate ohne Pfadbezug brauchen den Hinweis "im selben Ordner speichern" nicht.
  const formatsWithoutPaths: OutputFormat[] = ['json', 'csv', 'youtube', 'markdown', 'bbcode']

  const localFormat = ref<OutputFormat>(props.outputFormat)
  const shareImageOpen = ref(false)
  const fullOpen = ref(false)

  /** Klick ins Code-Fenster öffnet die große Ansicht, außer beim Markieren von Text. */
  const openFull = () => {
    if (!hasContent.value) return
    if (window.getSelection()?.toString()) return
    fullOpen.value = true
  }

  watch(
    () => props.outputFormat,
    (value) => {
      localFormat.value = value
    },
  )

  const setFormat = (format: string) => {
    localFormat.value = format as OutputFormat
    emit('update:outputFormat', format as OutputFormat)
  }

  const hasContent = computed(() => props.playlistContent.length > 0)
  const lines = computed(() => (hasContent.value ? props.playlistContent.split('\n') : []))
  const lineCount = computed(() => lines.value.length)
  const pathModes = computed<SegmentedOption[]>(() => [
    { value: 'name', label: t.value('path_mode_name') },
    { value: 'relative', label: t.value('path_mode_relative') },
  ])

  // Mit Basis-Pfad/URL sind die Verweise absolut, ein Ablage-Hinweis entfällt.
  // Formate zum Posten (YouTube, Markdown, BBCode) enthalten gar keine Verweise;
  // Pfad-Modus und Basis entfallen.
  const formatsForPosting: OutputFormat[] = ['youtube', 'markdown', 'bbcode']
  const usesPaths = computed(() => !formatsForPosting.includes(localFormat.value))

  const pathNotice = computed(() => {
    if (formatsWithoutPaths.includes(localFormat.value) || props.basePath.trim()) return null
    return props.pathMode === 'relative' ? 'notice_paths_relative' : 'notice_m3u'
  })
  const fileName = computed(
    () => `${props.playlistName.trim() || 'playlist'}.${fileExtensionOf(localFormat.value)}`,
  )

  const isDirective = (line: string) => line.startsWith('#')

  const handleCopy = async () => {
    if (!hasContent.value) {
      toast.error(t.value('alert_create_first'))
      return
    }
    try {
      await navigator.clipboard.writeText(props.playlistContent)
      toast.success(t.value('toast_copied'))
      emit('copied')
    } catch {
      toast.error(t.value('toast_copy_error'))
    }
  }

  // Ohne Web Share API (z. B. Firefox am Desktop) entfällt der Button.
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function'

  /**
   * Endungen, die Chrome beim Teilen von Dateien zulässt. `canShare` meldet auf dem
   * Desktop auch für andere Typen true, `share` lehnt sie dann mit NotAllowedError
   * („Permission denied“) ab. Alle übrigen Formate werden deshalb als Text geteilt.
   */
  const FILE_SHARE_EXTENSIONS = new Set(['txt', 'csv'])

  /**
   * Teilt die Playlist: TXT, CSV und YouTube-Kapitel als Datei, alle anderen Formate
   * als Text. Lehnt das System ab, landet der Inhalt in der Zwischenablage.
   */
  const handleShare = async () => {
    if (!hasContent.value) {
      toast.error(t.value('alert_create_first'))
      return
    }
    const title = props.playlistName.trim() || 'playlist'
    const file = new File([props.playlistContent], fileName.value, {
      type: FORMAT_MIME[localFormat.value],
    })
    let asFile = FILE_SHARE_EXTENSIONS.has(fileExtensionOf(localFormat.value))
    try {
      asFile &&= navigator.canShare?.({ files: [file] }) ?? false
    } catch {
      asFile = false
    }
    try {
      await navigator.share(
        asFile ? { files: [file], title } : { title, text: props.playlistContent },
      )
    } catch (err) {
      if ((err as Error | null)?.name === 'AbortError') return
      console.warn('Could not share playlist:', err)
      try {
        await navigator.clipboard.writeText(props.playlistContent)
        toast.info(t.value('toast_share_copied'))
      } catch {
        toast.error(t.value('toast_share_error'))
      }
    }
  }

  const handleSave = () => {
    emit('save')
  }
</script>

<style scoped>
  /* Bleibt beim Scrollen sichtbar, solange die App-Seite zweispaltig ist. */
  .playlist-preview {
    position: sticky;
    top: var(--ds-space-5);
  }

  @media (max-width: 768px) {
    .playlist-preview {
      position: static;
    }
  }

  .playlist-preview__body {
    display: flex;
    flex-direction: column;
    gap: var(--ds-space-3);
  }

  .playlist-preview__notes-summary {
    display: flex;
    align-items: center;
    gap: var(--ds-space-2);
    min-height: var(--ds-control-sm);
    cursor: pointer;
    font-size: var(--ds-text-sm);
    color: var(--ds-text-2);
    list-style: none;
  }

  .playlist-preview__notes-summary::-webkit-details-marker {
    display: none;
  }

  .playlist-preview__notes-summary::before {
    content: '';
    width: 0.5em;
    height: 0.5em;
    border-right: 2px solid currentColor;
    border-bottom: 2px solid currentColor;
    transform: rotate(-45deg);
    transition: transform var(--ds-duration);
  }

  .playlist-preview__notes[open] > .playlist-preview__notes-summary::before {
    transform: rotate(45deg);
  }

  .playlist-preview__notes-summary:hover {
    color: var(--ds-text);
  }

  .playlist-preview__notes-summary:focus-visible {
    border-radius: var(--ds-radius-sm);
    box-shadow: var(--ds-focus-ring);
    outline: none;
  }

  .playlist-preview__notes-body {
    display: flex;
    flex-direction: column;
    gap: var(--ds-space-3);
    padding-top: var(--ds-space-2);
  }

  .playlist-preview__format-desc {
    margin: 0;
    font-size: var(--ds-text-sm);
    line-height: var(--ds-leading);
    color: var(--ds-text-2);
  }

  .playlist-preview__code {
    border: var(--ds-border-width) solid var(--ds-border);
    border-radius: var(--ds-radius-md);
    background: var(--ds-surface-0);
    overflow: hidden;
  }

  .playlist-preview__code--zoomable {
    cursor: zoom-in;
  }

  .playlist-preview__lines--full {
    min-height: 0;
    max-height: none;
    overflow: visible;
    cursor: text;
  }

  .playlist-preview__code-header {
    display: flex;
    align-items: center;
    gap: var(--ds-space-2);
    padding: var(--ds-space-2) var(--ds-space-3);
    border-bottom: var(--ds-border-width) solid var(--ds-border);
  }

  .playlist-preview__file-name {
    flex: 1;
    min-width: 0;
    font-family: var(--ds-font-mono);
    font-size: var(--ds-text-xs);
    color: var(--ds-text-2);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .playlist-preview__line-count {
    font-size: var(--ds-text-xs);
    color: var(--ds-text-3);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .playlist-preview__lines {
    list-style: none;
    margin: 0;
    padding: var(--ds-space-3) var(--ds-space-3);
    min-height: 200px;
    max-height: 340px;
    overflow: auto;
    font-family: var(--ds-font-mono);
    font-size: var(--ds-text-sm);
    line-height: 1.6;
    scrollbar-width: thin;
  }

  .playlist-preview__line {
    display: grid;
    grid-template-columns: 28px minmax(0, 1fr);
    column-gap: var(--ds-space-3);
  }

  .playlist-preview__line-number {
    text-align: right;
    color: var(--ds-text-3);
    user-select: none;
  }

  .playlist-preview__line-text {
    color: var(--ds-text);
    white-space: pre-wrap;
    word-break: break-all;
  }

  .playlist-preview__line-text--directive {
    color: var(--ds-text-2);
  }

  .playlist-preview__empty {
    min-height: 200px;
    justify-content: center;
  }

  .playlist-preview__actions {
    display: flex;
    justify-content: flex-end;
    gap: var(--ds-space-2);
    flex-wrap: wrap;
  }

  /* Auf schmalen Bildschirmen volle Breite für Textbuttons; Icons bleiben quadratisch. */
  @media (max-width: 480px) {
    .playlist-preview__actions > .ui-button {
      flex: 1 1 100%;
    }
  }
</style>
