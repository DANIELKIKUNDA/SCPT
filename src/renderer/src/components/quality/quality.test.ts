import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { controls, decode, guide, marker, preset, topics } from '../../../../remotion/scenes/atelier'
import { canSolve } from '../../../../remotion/scenes/exercise'
import { compose, output } from '../documents/course'
import { completeCourse } from '../documents/complete-course'
import { wrongSums } from './arithmetic'
import { contrast, fingerprint, inspect, type QualityInput } from './quality'

type Scene = QualityInput['scenes'][number]
const scene = (patch: Partial<Scene> = {}): Scene => ({
  id: 's' + Math.random(), type: 'texte', titre: 'Titre', texteAffiche: 'Une idée claire.', narrationTexte: 'Voici une idée claire.', dureeMs: 5000,
  mediaId: null, composition: { backgroundColor: '#0b1020', layout: 'centered' }, ...patch
})
const project = (scenes: Scene[], patch: Partial<QualityInput> = {}): QualityInput => {
  const total = scenes.reduce((n, s) => n + s.dureeMs, 0)
  return { scenes, media: [],
    voice: { statut: 'validee', priseFinaleId: 'p', prises: [{ id: 'p', dureeMs: total, checksum: 'c' }] },
    subtitles: { statut: 'validee', segments: [{ id: 'a', ordre: 1, debutMs: 0, finMs: 3000, texte: 'Une idée claire.', position: 'bas' }] }, ...patch }
}
const codes = (input: QualityInput): string[] => inspect(input).map(f => f.code)

describe('Relecture des calculs', () => {
  it.each(['18 ÷ 6 = 3', '3 A × 6 Ω = 18 V', '20 m/s × 15 s = 300 m', 'I = 18 ÷ 7 ≈ 2,57 A', '10 / 3 = 3,33', '10 / 3 = 3,3', '2 + 3 × 4 = 14', '−5 + 3 = −2',
    '4 000 + 500 = 4 500', '0,1 + 0,2 = 0,3', '2 kN × 3 m = 6 000 N·m', '90 km/h ÷ 1 = 25 m/s', '3 km + 500 m = 3 500 m'])('accepte %s', text => {
    expect(wrongSums(text)).toEqual([])
  })
  it.each(['2x + 1 = 9', 'x + 5 = 9', '3 × 10² = 300', '5 + 2 × 3 = 6 + 5', '(2 + 3) × 4 = 20', '2² + 3 × 5 = 19', 'log 2 + 3 = 7x', 'En binaire, 1 + 1 = 10',
    'f(2) + 3 = 9', '√9 + 2 = 5', '2 + 3 = 5x', 'a = 2 × b', '20 % × 50 = 10', 'y = 2 + 3 = 5', '1/2 + 1/3 = 5/6'])('laisse à l’enseignant le cas ambigu %s', text => {
    expect(wrongSums(text)).toEqual([])
  })
  it.each([['18 ÷ 6 = 4', 3], ['3 A × 6 Ω = 12 V', 18], ['Donc 7 × 8 = 54.', 56], ['2 + 3 × 4 = 20', 14], ['12,5 + 2,5 = 14', 15], ['d = 20 × 15 = 350 m', 300]])('signale %s', (text, expected) => {
    expect(wrongSums(text).map(s => s.expected)).toEqual([expected])
  })
  it('reste rapide sur un texte long', () => {
    const start = performance.now()
    for (const text of ['1 + '.repeat(5000), '1 '.repeat(10000), '123 456 '.repeat(2500), '1 + 1 = '.repeat(2500)]) wrongSums(text)
    expect(performance.now() - start).toBeLessThan(3000)
  })
  it('signale une division par zéro', () => expect(wrongSums('5 ÷ 0 = 0')).toHaveLength(1))
})

describe('Contrôle qualité', () => {
  it('ne signale rien sur un cours simple et propre', () => expect(inspect(project([scene()]))).toEqual([]))

  // Corpus de défauts : un défaut introduit à la fois, le code attendu doit apparaître.
  const image = { id: 'm', type: 'image', nomOriginal: 'photo.png', statut: 'disponible', droits: 'libre' as const, largeur: 1920, checksum: 'x' }
  const segment = { id: 'a', ordre: 1, debutMs: 0, finMs: 3000, texte: 'Une idée claire.', position: 'bas' as const }
  const defects: [string, QualityInput][] = [
    ['aucune-scene', project([])],
    ['scene-vide', project([scene({ texteAffiche: ' ' })])],
    ['modele-illisible', project([scene({ texteAffiche: marker + '{"id":7' })])],
    ['scene-repetee', project([scene(), scene()])],
    ['sans-titre', project([scene({ titre: ' ' })])],
    ['calcul-faux', project([scene({ texteAffiche: 'I = 18 ÷ 6 = 4 A' })])],
    ['calcul-faux', project([scene({ narrationTexte: 'On calcule 7 × 8 = 54.' })])],
    ['voix-et-animation', project([scene({ dureeMs: 15000, texteAffiche: marker + JSON.stringify(preset(7)), narrationTexte: 'La tension vaut 24 volts.' })])],
    ['ecran-charge', project([scene({ texteAffiche: 'mot '.repeat(90) })])],
    ['contraste', project([scene({ composition: { backgroundColor: '#808080', layout: 'centered' } })])],
    ['debit-rapide', project([scene({ narrationTexte: 'mot '.repeat(40) })])],
    ['long-silence', project([scene({ dureeMs: 30000 })])],
    ['sans-voix', project([scene(), scene({ texteAffiche: 'Autre', narrationTexte: null })])],
    ['media-absent', project([scene({ mediaId: 'm' })])],
    ['media-absent', project([scene({ mediaId: 'm' })], { media: [{ ...image, statut: 'manquante' }] })],
    ['media-interdit', project([scene({ mediaId: 'm' })], { media: [{ ...image, droits: 'interdite' }] })],
    ['droits-inconnus', project([scene({ mediaId: 'm' })], { media: [{ ...image, droits: 'inconnue' }] })],
    ['image-petite', project([scene({ mediaId: 'm' })], { media: [{ ...image, largeur: 400 }] })],
    ['sans-question', project([1, 2, 3, 4, 5].map(n => scene({ texteAffiche: 'Idée ' + n })))],
    ['sans-synthese', project([1, 2, 3, 4, 5].map(n => scene({ texteAffiche: 'Idée ' + n })))],
    ['voix-absente', project([scene()], { voice: { statut: 'brouillon', priseFinaleId: null, prises: [] } })],
    ['voix-ancienne', project([scene()], { voice: { statut: 'obsolete', priseFinaleId: 'p', prises: [{ id: 'p', dureeMs: 5000, checksum: 'c' }] } })],
    ['voix-decalee', project([scene()], { voice: { statut: 'validee', priseFinaleId: 'p', prises: [{ id: 'p', dureeMs: 9000, checksum: 'c' }] } })],
    ['sans-sous-titres', project([scene()], { subtitles: { statut: 'brouillon', segments: [] } })],
    ['sous-titres-anciens', project([scene()], { subtitles: { statut: 'a_resynchroniser', segments: [segment] } })],
    ['sous-titres-rapides', project([scene()], { subtitles: { statut: 'validee', segments: [{ ...segment, finMs: 300 }] } })],
    ['sous-titres-superposes', project([scene()], { subtitles: { statut: 'validee', segments: [segment, { ...segment, id: 'b', debutMs: 2000, finMs: 4000 }] } })],
    ['sous-titres-apres-fin', project([scene()], { subtitles: { statut: 'validee', segments: [{ ...segment, debutMs: 7000, finMs: 9000 }] } })]
  ]
  it.each(defects)('détecte %s', (code, input) => expect(codes(input)).toContain(code))
  it('place les défauts bloquants en premier et indique la scène', () => {
    const found = inspect(project([scene({ titre: null }), scene({ texteAffiche: '' })]))
    expect(found[0]).toMatchObject({ code: 'scene-vide', scene: 2 })
  })

  it('ne contredit aucun des ateliers fournis, aux réglages par défaut et aux limites', () => {
    for (const id of topics.keys()) {
      const range = controls[id] ?? []
      const settings = [[preset(id).a, preset(id).b], range.map(c => c[1]), range.map(c => c[2])]
      for (const [a = 0, b = 0] of settings) for (const worked of canSolve(id) ? [false, true] : [false]) {
        const text = marker + JSON.stringify({ ...preset(id), a, b, ...(worked ? { worked } : {}) })
        const lab = decode(text)
        expect(lab, topics[id][0]).toBeTruthy()
        const found = codes(project([scene({ texteAffiche: text, narrationTexte: guide(lab!).join('\n'), dureeMs: 60000 })]))
        expect(found.filter(c => c !== 'long-silence'), topics[id][0] + ' ' + a + ' ' + b).toEqual([])
      }
    }
  })

  // Cours de référence de plusieurs disciplines, préparés par le générateur réel.
  const lessons: Record<string, string> = {
    Électricité: 'Observation : Une lampe brille moins quand on ajoute une résistance.\n\nLoi d’Ohm : U = 18 V, R = 6 Ω\n\nSi la résistance double, que devient l’intensité ?\n\nÀ retenir : À tension constante, doubler la résistance divise l’intensité par deux.',
    Mécanique: 'MRU : v = 12 m/s, t = 5 s\n\nExplication : La distance vaut 12 m/s × 5 s = 60 m.\n\nQue se passe-t-il si la durée double ?',
    Mathématiques: 'Définition : Une équation du premier degré possède une inconnue.\n\n2x + 1 = 9\n\nRésultat : La solution est 4, car 2 × 4 + 1 = 9.',
    Programmation: 'Java\nint a = 8;\nint b = a;\na = a + 4;\nSystem.out.println(b);\n\nÀ retenir : Copier un entier conserve sa valeur.',
    Français: 'Définition : Le sujet commande l’accord du verbe.\n\nExemple : Les élèves lisent un roman.\n\nQuel est le sujet du verbe ?',
    Histoire: 'Introduction : Le Congo accède à l’indépendance le 30 juin 1960.\n\nExplication : La Table ronde se tient à Bruxelles entre janvier et février 1960.'
  }
  it.each(Object.entries(lessons))('accepte sans fausse alerte le cours de référence %s', (name, text) => {
    const rows = completeCourse(compose([{ origin: 'Page 1', text }], 130, true), { name, goal: 'Comprendre et appliquer.', brand: 'SCPT', summary: '', solve: true }, 130)
    const found = inspect(project(rows.map(r => scene({ titre: r.title, texteAffiche: output(r), narrationTexte: r.voice, dureeMs: r.seconds * 1000 }))))
    expect(found.filter(f => f.level !== 'conseil')).toEqual([])
  })
  it('accepte les calculs du projet d’exemple', () => {
    const example = JSON.parse(readFileSync('src/main/examples/logarithmes.json', 'utf8')) as { scenes: Partial<Scene>[] }
    expect(example.scenes.length).toBeGreaterThan(5)
    const scenes = example.scenes.map(s => scene({ ...s, dureeMs: 60000 }))
    expect(inspect(project(scenes)).filter(f => ['bloquant'].includes(f.level) || f.theme === 'Sciences')).toEqual([])
  })

  it('mesure le contraste selon la formule WCAG', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5)
    expect(contrast('#777777', '#ffffff')).toBeCloseTo(4.48, 2)
  })
  it('change d’empreinte dès que le contenu relu change', () => {
    const base = project([scene({ id: 'x' })]), before = fingerprint(base)
    expect(fingerprint(structuredClone(base))).toBe(before)
    expect(fingerprint({ ...base, scenes: [{ ...base.scenes[0], narrationTexte: 'Autre' }] })).not.toBe(before)
    expect(fingerprint({ ...base, voice: { ...base.voice, prises: [{ id: 'p', dureeMs: 5000, checksum: 'd' }] } })).not.toBe(before)
    expect(fingerprint({ ...base, subtitles: { ...base.subtitles, segments: [] } })).not.toBe(before)
  })
})
