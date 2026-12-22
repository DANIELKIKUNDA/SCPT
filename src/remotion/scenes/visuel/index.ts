import type { Shape } from '../atelier'
import { Canvas, gold, grid, mint, rowsOf, sub, VisuelError, white, wrapText, ink, type Model } from './canvas'
import { courbe, quadratique } from './maths'
import { classes, processus, sequence, sql, tableur } from './informatique'
import { atome, cellule, labo } from './sciences'
import { frise, journal, qcm } from './gestion'

const builders = { courbe, quadratique, sql, classes, sequence, tableur, processus, cellule, labo, atome, journal, qcm, frise }
export type VisuelKind = keyof typeof builders
export const visuelKinds = Object.keys(builders) as VisuelKind[]

/** Modèles proposés à l’enseignant. Le texte est à la fois l’exemple et le mode d’emploi. */
export const catalogue: { kind: VisuelKind; name: string; domain: string; sample: string }[] = [
  { kind: 'courbe', name: 'Courbe de fonction', domain: 'Mathématiques', sample: 'Courbe : y = x² − 4x + 3 ; x de −1 à 5' },
  { kind: 'courbe', name: 'Logarithme', domain: 'Mathématiques', sample: 'Courbe : y = log₂(x) ; x de 0 à 16' },
  { kind: 'quadratique', name: 'Équation du second degré', domain: 'Mathématiques', sample: 'Équation : x² − 5x + 6 = 0' },
  { kind: 'qcm', name: 'Question d’examen', domain: 'Examens', sample: 'Question : Combien vaut log₂(32) ?\nA. 2\nB. 3\nC. 4\nD. 5\nE. 6\nRésolution : Cherchons l’exposant de 2 qui donne 32.\n2⁵ = 32, donc log₂(32) = 5.\nRéponse : D' },
  { kind: 'sql', name: 'Requête SQL', domain: 'Bases de données', sample: 'Table Eleves : Id, Nom, Classe, Note\n1, Amani, 4A, 72\n2, Bahati, 4B, 58\n3, Neema, 4A, 85\n4, Furaha, 4B, 91\nRequête : SELECT Nom, Note FROM Eleves WHERE Note >= 70 ORDER BY Note DESC' },
  { kind: 'classes', name: 'Modèle de données', domain: 'Bases de données', sample: 'Entité Eleve : #id ; nom ; prenom\nEntité Classe : #code ; libelle\nEntité Cours : #ref ; intitule\nEleve (1,1) -- (0,n) Classe : appartient\nClasse (1,n) -- (1,n) Cours : suit' },
  { kind: 'classes', name: 'Diagramme de classes', domain: 'Génie logiciel', sample: 'Classe Compte : - solde: double ; + deposer() ; + retirer()\nClasse Epargne : - taux: double ; + interets()\nClasse Client : - nom: String\nEpargne --|> Compte\nClient "1" -- "0..*" Compte : possède' },
  { kind: 'sequence', name: 'Diagramme de séquence', domain: 'Génie logiciel', sample: 'Acteurs : Client, Serveur, Base\nClient -> Serveur : demande de connexion\nServeur -> Base : vérifier le mot de passe\nBase --> Serveur : compte valide\nServeur --> Client : accès autorisé' },
  { kind: 'processus', name: 'Étapes d’une méthode', domain: 'Génie logiciel', sample: 'Cycle en cascade : Analyse des besoins -> Conception -> Codage -> Tests -> Mise en service' },
  { kind: 'tableur', name: 'Feuille Excel', domain: 'Bureautique', sample: 'Tableur : Article | Prix | Quantité | Total\nCahier | 500 | 3 | =B2*C2\nStylo | 300 | 5 | =B3*C3\nRègle | 700 | 2 | =B4*C4\nTotal | | | =SOMME(D2:D4)' },
  { kind: 'journal', name: 'Écriture au journal', domain: 'Comptabilité', sample: 'Journal : Achat de marchandises au comptant\nDébit 601 Achats de marchandises : 500 000\nCrédit 571 Caisse : 500 000' },
  { kind: 'cellule', name: 'Mitose', domain: 'Biologie', sample: 'Mitose : 2n = 4' },
  { kind: 'cellule', name: 'Méiose', domain: 'Biologie', sample: 'Méiose : 2n = 4' },
  { kind: 'labo', name: 'Dosage au laboratoire', domain: 'Chimie', sample: 'Dosage : Va = 20 mL, Cb = 0,1 mol/L, Ve = 15 mL' },
  { kind: 'atome', name: 'Atome et couches', domain: 'Chimie', sample: 'Atome : sodium, Z = 11' },
  { kind: 'frise', name: 'Chronologie', domain: 'Histoire', sample: 'Chronologie : Vers l’indépendance du Congo\nJanvier 1960 : Table ronde politique à Bruxelles\nMai 1960 : élections législatives\n30 juin 1960 : proclamation de l’indépendance' }
]

export interface Visuel { kind: VisuelKind; source: string; brand?: string; partMs?: number[] }
export const visuelPrefix = 'SCPT-VISUEL/1 '
const cache = new Map<string, Model>()
export function model(kind: VisuelKind, source: string): Model {
  const key = kind + '\n' + source, known = cache.get(key)
  if (known) return known
  if (source.length > 4000) throw new VisuelError('Texte trop long : 4 000 caractères au maximum.')
  const built = builders[kind](source)
  if (cache.size > 60) cache.delete(cache.keys().next().value!)
  cache.set(key, built)
  return built
}
export function visuelIssue(kind: VisuelKind, source: string): string {
  try { model(kind, source); return '' } catch (e) { return e instanceof VisuelError ? e.message : 'Texte non reconnu. Reprenez l’exemple.' }
}
export const encodeVisuel = (v: Visuel): string => visuelPrefix + JSON.stringify(v)
export function decodeVisuel(text?: string | null): Visuel | null {
  if (!text?.startsWith(visuelPrefix) || text.length > 12000) return null
  try {
    const { kind, source, brand, partMs } = JSON.parse(text.slice(visuelPrefix.length)) as Visuel
    if (!visuelKinds.includes(kind) || typeof source !== 'string' || visuelIssue(kind, source)) return null
    const v: Visuel = { kind, source }
    if (brand !== undefined) { if (typeof brand !== 'string' || brand.length > 22) return null; v.brand = brand }
    // Des repères qui ne correspondent plus aux étapes sont ignorés, pas la scène.
    if (Array.isArray(partMs) && partMs.length === model(kind, source).steps.length && partMs.every(n => Number.isInteger(n) && n >= 100 && n <= 300000)) v.partMs = partMs
    return v
  } catch { return null }
}
export const visuelNarration = (v: Pick<Visuel, 'kind' | 'source'>): string => model(v.kind, v.source).steps.map(s => s.say).join('\n')

/** Étape et avancement. Sans mesure de voix, chaque étape dure selon la longueur de son texte. */
export function progressAt(v: Visuel, p: number): { step: number; u: number; marks: number[] } {
  const steps = model(v.kind, v.source).steps, weights = v.partMs ?? steps.map(s => 14 + s.say.length), total = weights.reduce((a, b) => a + b, 0)
  let sum = 0
  const marks = [0, ...weights.map(w => (sum += w) / total)], t = Math.max(0, Math.min(1, p))
  const step = Math.min(steps.length - 1, Math.max(0, marks.findIndex(m => m > t) - 1 < 0 ? steps.length - 1 : marks.findIndex(m => m > t) - 1))
  return { step, u: Math.min(1, (t - marks[step]) / (marks[step + 1] - marks[step])), marks }
}

export function drawVisuel(v: Visuel, p: number, portrait = false, reduced = false): { W: number; H: number; shapes: Shape[] } {
  const m = model(v.kind, v.source), { step, u, marks } = progressAt(v, p), c = new Canvas(portrait), { W, H } = c
  c.rect(0, 0, W, H, ink, 22); c.rect(32, 26, 7, 58, mint, 3)
  c.text(54, 44, m.subject, 18, mint, W - 330); c.text(54, 84, m.title, 36, white, W - 230, 'start', false, 50)
  c.text(W - 32, 44, v.brand ?? 'VOLCANO TECH', 19, gold, 220, 'end'); c.text(W - 32, 82, `${step + 1} sur ${m.steps.length}`, 24, sub, 120, 'end')
  m.draw(c, step, reduced ? 1 : u)
  c.text(W / 2, H - 46, m.steps[step].label, 28, gold, W - 90, 'middle')
  c.rect(32, H - 24, W - 64, 6, grid, 3); c.rect(32, H - 24, (W - 64) * Math.max(0, Math.min(1, p)), 6, mint, 3)
  for (const mark of marks.slice(1, -1)) c.dot(32 + (W - 64) * mark, H - 21, 6, p >= mark ? mint : sub, ink)
  return { W, H, shapes: c.shapes }
}

const openers: [RegExp, VisuelKind][] = [
  [/^table\s+[\p{L}_][\p{L}\p{N}_]*\s*[:(]/iu, 'sql'], [/^(?:tableur|excel|feuille)\s*:/iu, 'tableur'], [/^(?:journal|écriture)\s*:/iu, 'journal'], [/^(?:chronologie|frise)\s*:/iu, 'frise'],
  [/^(?:classe|interface|entité)\s+[\p{L}_][\p{L}\p{N}_]*\s*:/iu, 'classes'], [/^(?:acteurs?\s*:|(?:diagramme de )?séquence\s*:)/iu, 'sequence'], [/^dosage\s*:/iu, 'labo'], [/^atome\s*(?::|de |d['’])/iu, 'atome'],
  [/^(?:mitose|m[ée]iose)\s*(?:$|:)/iu, 'cellule'], [/^courbes?\s*(?:de la fonction\s*)?:/iu, 'courbe']
]
export interface Detection { visuel?: Visuel; issue?: string; kind: VisuelKind }
/** Bloc écrit dans la forme d’un modèle. Les données viennent toujours du texte. */
export function detect(source: string): Detection | null {
  const text = source.trim(), first = rowsOf(text)[0] ?? ''
  let kind = openers.find(([pattern]) => pattern.test(first))?.[1]
  if (!kind && /(?:x²|x\^2)/iu.test(text) && /=\s*[−+-]?\d+\.?$/u.test(text) && rowsOf(text).length === 1 && /^(?:résoudre|résolvons|équation|[−+-]?\d*\s*x)/iu.test(first)) kind = 'quadratique'
  if (!kind && /^A\s*[.)]\s/mu.test(text) && /^B\s*[.)]\s/mu.test(text)) kind = 'qcm'
  if (!kind && /^[^:\n]{1,40}:\s*[^\n]+(?:->|→)[^\n]+(?:->|→)/u.test(text) && rowsOf(text).length === 1) kind = 'processus'
  if (!kind) return null
  const issue = visuelIssue(kind, text)
  return issue ? { kind, issue } : { kind, visuel: { kind, source: text } }
}
/** Notion reconnue dans une explication en prose. Un seul schéma par notion et par cours. */
export function suggestFor(paragraph: string): Visuel | null {
  const text = paragraph.replace(/\s+/gu, ' ')
  const tryOne = (kind: VisuelKind, source: string): Visuel | null => visuelIssue(kind, source) ? null : { kind, source }
  if (/\bm[ée]iose\b/iu.test(text)) return tryOne('cellule', 'Méiose : 2n = 4')
  if (/\bmitose\b/iu.test(text)) return tryOne('cellule', 'Mitose : 2n = 4')
  const atom = /\batome (?:de |d['’])(\p{L}+)/iu.exec(text)
  if (atom) { const v = tryOne('atome', 'Atome : ' + atom[1].toLowerCase()); if (v) return v }
  const f = /(?:[fgh]\s*\(\s*x\s*\)|\by)\s*=\s*([^.;:?!]*?)(?=\s*(?:[.;:?!]|,\s|$| (?:est|sur|pour|avec|et|a |admet|dont|qui|où)\b))/iu.exec(text)
  if (f && /x/iu.test(f[1])) return tryOne('courbe', 'Courbe : y = ' + f[1].trim())
  return null
}
export { wrapText }
export type { Model }
