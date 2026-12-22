import type { MediaDto, NarrationTrackDto, SceneDto, SubtitleTrackDto } from '../../../../shared/types/electron-api'
import { qualityLevels, type QualityFinding } from '../../../../shared/types/quality'
import { decode, guide } from '../../../../remotion/scenes/atelier'
import { canSolve, solution } from '../../../../remotion/scenes/exercise'
import { readChapter } from '../../../../remotion/scenes/chapter'
import { readLesson } from '../../../../remotion/scenes/lesson'
import { decodeVisuel } from '../../../../remotion/scenes/visuel'
import { readMotion } from '../../../../remotion/scenes/mru'
import { PREVIEW_THEMES, resolveThemeForBackground } from '../../../../remotion/themes/themes'
import { readNumber, wrongSums } from './arithmetic'

export interface QualityInput {
  scenes: Pick<SceneDto, 'id' | 'type' | 'titre' | 'narrationTexte' | 'texteAffiche' | 'dureeMs' | 'mediaId' | 'composition' | 'sources'>[]
  media: Pick<MediaDto, 'id' | 'type' | 'nomOriginal' | 'statut' | 'droits' | 'largeur' | 'checksum'>[]
  voice: Pick<NarrationTrackDto, 'priseFinaleId' | 'statut'> & { prises: Pick<NarrationTrackDto['prises'][number], 'id' | 'dureeMs' | 'checksum'>[] }
  subtitles: Pick<SubtitleTrackDto, 'statut' | 'segments'>
}

export const limits = {
  wordsPerMinute: 200,
  quietMs: 15000,
  screenCharacters: 320,
  screenLines: 10,
  contrast: 3,
  charactersPerSecond: 21,
  voiceGapMs: 1000,
  imageWidth: 1280
}

const words = (text: string): number => text.match(/[\p{L}\p{N}]+/gu)?.length ?? 0
const show = (value: number): string => String(Math.round(value * 100) / 100).replace('.', ',').replace('-', '−')

/** Rapport de contraste WCAG entre deux couleurs hexadécimales. */
export function contrast(first: string, second: string): number {
  const luminance = (color: string): number => {
    const hex = /^#([0-9a-f]{6})$/iu.exec(color.trim())?.[1]
    if (!hex) return NaN
    const [r, g, b] = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const [low, high] = [luminance(first), luminance(second)].sort((a, b) => a - b)
  return (high + 0.05) / (low + 0.05)
}

function numbers(text: string): Set<number> {
  return new Set((text.match(/\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?:[.,]\d+)?|\d+(?:[.,]\d+)?/gu) ?? []).map(readNumber))
}

function readable(scene: QualityInput['scenes'][number]) {
  const text = scene.texteAffiche ?? ''
  const lab = decode(text), chapter = readChapter(text), lesson = readLesson(text), motion = readMotion(text), visuel = decodeVisuel(text)
  const screen = chapter ? chapter.body : lesson ? lesson.lines.join('\n') : lab || motion || visuel ? '' : text
  return { lab, chapter, lesson, motion, screen, visuel, model: !!(lab || chapter || lesson || motion || visuel),
    broken: /^SCPT-/u.test(text) && !(lab || chapter || lesson || visuel) }
}

export function inspect(input: QualityInput): QualityFinding[] {
  const found: QualityFinding[] = []
  const { scenes, media, voice, subtitles } = input
  if (!scenes.length) {
    return [{ code: 'aucune-scene', level: 'bloquant', theme: 'Contenu', target: 'scenes', title: 'Le montage est vide', detail: 'Ajoutez au moins une scène.' }]
  }
  const add = (index: number, finding: Omit<QualityFinding, 'scene' | 'sceneId' | 'target'> & { target?: QualityFinding['target'] }): void => {
    found.push({ target: 'scenes', ...finding, scene: index + 1, sceneId: scenes[index].id })
  }
  const narrated = scenes.some(scene => scene.narrationTexte?.trim())
  const library = new Map(media.map(item => [item.id, item]))
  let question = false, summary = false, previous = ''

  scenes.forEach((scene, i) => {
    const text = scene.texteAffiche?.trim() ?? '', spoken = scene.narrationTexte?.trim() ?? ''
    const { lab, chapter, lesson, visuel, model, screen, broken } = readable(scene)
    if (chapter?.role === 'Question' || lesson?.format === 'Question' || lab?.worked || lab?.look?.question || visuel?.kind === 'qcm' || visuel?.kind === 'quadratique' || screen.trimEnd().endsWith('?')) question = true
    if (chapter?.role === 'Synthèse' || lesson?.format === 'Synthèse' || /synthèse|retenir|conclusion|bilan|résumé/iu.test(scene.titre ?? '')) summary = true

    if (!text && !scene.mediaId) add(i, { code: 'scene-vide', level: 'bloquant', theme: 'Contenu', title: 'Scène vide', detail: 'Ajoutez un texte ou un média, ou supprimez la scène.' })
    if (broken) add(i, { code: 'modele-illisible', level: 'bloquant', theme: 'Contenu', title: 'Animation illisible', detail: 'Le modèle enregistré est incomplet. Le code interne s’afficherait à l’écran. Recréez l’animation.' })
    if (text && text === previous) add(i, { code: 'scene-repetee', level: 'verifier', theme: 'Contenu', title: 'Même écran que la scène précédente', detail: 'Vérifiez que cette répétition est voulue.' })
    previous = text
    if (!scene.titre?.trim()) add(i, { code: 'sans-titre', level: 'conseil', theme: 'Contenu', title: 'Scène sans titre', detail: 'Le titre sert de nom de chapitre dans le lecteur de classe.' })

    if (scene.type !== 'code' && !lab) {
      for (const sum of [...new Map([...wrongSums(screen), ...wrongSums(spoken)].map(s => [s.text, s])).values()]) {
        add(i, { code: 'calcul-faux', level: 'verifier', theme: 'Sciences', title: 'Calcul à vérifier', detail: `« ${sum.text} ». ${Number.isFinite(sum.expected) ? 'Le calcul donne ' + show(sum.expected) + '.' : 'Division par zéro.'}` })
      }
    }
    if (lab && spoken && lab.id >= 3) {
      const known = numbers([lab.a, lab.b, ...guide(lab), ...(canSolve(lab.id) ? solution(lab).values : [])].join(' ; '))
      const unknown = [...numbers(spoken)].filter(value => !known.has(value))
      if (unknown.length) add(i, { code: 'voix-et-animation', level: 'verifier', theme: 'Sciences', title: 'La voix et l’animation donnent des valeurs différentes', detail: `Absent de l’animation : ${unknown.slice(0, 5).map(show).join(' ; ')}. Vérifiez les réglages ou le texte lu.` })
    }

    if (scene.type === 'texte' && !model && (screen.length > limits.screenCharacters || screen.split(/\r?\n/u).length > limits.screenLines)) {
      add(i, { code: 'ecran-charge', level: 'verifier', theme: 'Lisibilité', title: 'Écran très chargé', detail: `${screen.length} caractères à lire. Divisez la scène ou gardez l’idée principale.` })
    }
    if (!model && text && scene.type !== 'image') {
      const background = scene.composition.backgroundColor
      const palette = resolveThemeForBackground(PREVIEW_THEMES.dark, background)
      const ratio = Math.min(contrast(palette.text, background), contrast(palette.mutedText, background))
      if (ratio < limits.contrast) add(i, { code: 'contraste', level: 'verifier', theme: 'Lisibilité', title: 'Texte peu lisible sur ce fond', detail: `Contraste ${show(ratio)} pour 1. Il faut au moins 3 pour 1. Choisissez un fond plus sombre ou plus clair.` })
    }

    const count = words(spoken), pace = count / (scene.dureeMs / 60000)
    if (count >= 12 && pace > limits.wordsPerMinute) add(i, { code: 'debit-rapide', level: 'verifier', theme: 'Voix', target: 'narration', title: 'Débit trop rapide', detail: `${count} mots en ${show(scene.dureeMs / 1000)} s. Allongez la scène ou raccourcissez le texte.` })
    else if (count && scene.dureeMs - count / 130 * 60000 > limits.quietMs) add(i, { code: 'long-silence', level: 'conseil', theme: 'Voix', target: 'narration', title: 'Long silence possible', detail: `${count} mots pour ${show(scene.dureeMs / 1000)} s. Vérifiez que la pause est voulue.` })
    else if (!count && narrated) add(i, { code: 'sans-voix', level: 'conseil', theme: 'Voix', title: 'Scène sans narration', detail: 'Les autres scènes sont lues. Vérifiez que ce silence est voulu.' })

    if (scene.mediaId) {
      const item = library.get(scene.mediaId)
      if (!item || item.statut !== 'disponible') add(i, { code: 'media-absent', level: 'bloquant', theme: 'Droits', target: 'media', title: 'Média introuvable', detail: `${item?.nomOriginal ?? 'Le média de la scène'} n’est plus disponible. Remplacez-le.` })
      else {
        if (item.droits === 'interdite') add(i, { code: 'media-interdit', level: 'bloquant', theme: 'Droits', target: 'media', title: 'Média interdit', detail: `Remplacez ${item.nomOriginal}.` })
        if (item.droits === 'inconnue') add(i, { code: 'droits-inconnus', level: 'verifier', theme: 'Droits', target: 'media', title: 'Droits à préciser', detail: `Indiquez l’origine de ${item.nomOriginal}.` })
        if (item.type === 'image' && item.largeur && item.largeur < limits.imageWidth) add(i, { code: 'image-petite', level: 'conseil', theme: 'Lisibilité', target: 'media', title: 'Image de petite taille', detail: `${item.largeur} pixels de large. Elle peut être floue en plein écran.` })
      }
    }
  })

  if (scenes.length >= 5 && !question) found.push({ code: 'sans-question', level: 'conseil', theme: 'Contenu', target: 'scenes', title: 'Aucune question aux élèves', detail: 'Ajoutez une question ou un exercice résolu pour vérifier la compréhension.' })
  if (scenes.length >= 5 && !summary) found.push({ code: 'sans-synthese', level: 'conseil', theme: 'Contenu', target: 'scenes', title: 'Aucune synthèse', detail: 'Terminez par les idées à retenir.' })

  const total = scenes.reduce((sum, scene) => sum + scene.dureeMs, 0)
  const take = voice.prises.find(item => item.id === voice.priseFinaleId)
  if (!take) found.push({ code: 'voix-absente', level: 'verifier', theme: 'Voix', target: 'narration', title: 'Aucune prise finale', detail: 'L’export MP4 a besoin d’une voix. Choisissez la prise finale.' })
  else {
    if (voice.statut === 'obsolete') found.push({ code: 'voix-ancienne', level: 'verifier', theme: 'Voix', target: 'narration', title: 'La voix ne correspond plus au texte', detail: 'Le texte a changé depuis l’enregistrement. Régénérez la voix ou vérifiez-la.' })
    if (Math.abs(take.dureeMs - total) > limits.voiceGapMs) found.push({ code: 'voix-decalee', level: 'verifier', theme: 'Voix', target: 'narration', title: 'La voix et les scènes n’ont pas la même durée', detail: `Voix ${show(take.dureeMs / 1000)} s, scènes ${show(total / 1000)} s. Adaptez les durées des scènes.` })
  }

  if (!subtitles.segments.length) found.push({ code: 'sans-sous-titres', level: 'conseil', theme: 'Sous-titres', target: 'subtitles', title: 'Pas de sous-titres', detail: 'Ils aident les élèves malentendants et les classes bruyantes.' })
  else {
    if (subtitles.statut === 'obsolete' || subtitles.statut === 'a_resynchroniser') found.push({ code: 'sous-titres-anciens', level: 'verifier', theme: 'Sous-titres', target: 'subtitles', title: 'Sous-titres à resynchroniser', detail: 'La narration a changé depuis leur création.' })
    const ordered = [...subtitles.segments].sort((a, b) => a.debutMs - b.debutMs)
    const fast = ordered.filter(item => item.texte.length / ((item.finMs - item.debutMs) / 1000) > limits.charactersPerSecond).length
    if (fast) found.push({ code: 'sous-titres-rapides', level: 'verifier', theme: 'Sous-titres', target: 'subtitles', title: 'Sous-titres trop rapides', detail: `${fast} sur ${ordered.length} passent trop vite pour être lus. Allongez-les ou raccourcissez le texte.` })
    if (ordered.some((item, i) => i > 0 && item.debutMs < ordered[i - 1].finMs)) found.push({ code: 'sous-titres-superposes', level: 'verifier', theme: 'Sous-titres', target: 'subtitles', title: 'Sous-titres superposés', detail: 'Deux segments s’affichent en même temps. Corrigez leurs horaires.' })
    if (ordered.some(item => item.finMs > total + limits.voiceGapMs)) found.push({ code: 'sous-titres-apres-fin', level: 'verifier', theme: 'Sous-titres', target: 'subtitles', title: 'Sous-titres après la fin du film', detail: 'Resynchronisez-les avec la narration.' })
  }
  return found.sort((a, b) => qualityLevels.indexOf(a.level) - qualityLevels.indexOf(b.level) || (a.scene ?? 0) - (b.scene ?? 0))
}

/**
 * Empreinte du contenu relu. Elle repère une modification faite après la validation.
 * Ce n’est ni une signature ni une protection contre la falsification.
 */
export function fingerprint(input: QualityInput): string {
  const { scenes, media, voice, subtitles } = input
  const used = new Set(scenes.map(scene => scene.mediaId))
  const text = JSON.stringify([
    scenes.map(s => [s.id, s.type, s.titre, s.narrationTexte, s.texteAffiche, s.dureeMs, s.mediaId, s.composition.backgroundColor, s.composition.layout]),
    media.filter(m => used.has(m.id)).map(m => [m.id, m.checksum, m.droits, m.statut]).sort((a, b) => a[0].localeCompare(b[0])),
    voice.prises.find(item => item.id === voice.priseFinaleId)?.checksum ?? null,
    subtitles.segments.map(s => [s.debutMs, s.finMs, s.texte, s.position])
  ])
  let a = 0xdeadbeef, b = 0x41c6ce57
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i)
    a = Math.imul(a ^ code, 2654435761)
    b = Math.imul(b ^ code, 1597334677)
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909)
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909)
  return (b >>> 0).toString(16).padStart(8, '0') + (a >>> 0).toString(16).padStart(8, '0')
}

