/** Contrôle qualité (phase 20.2). Types communs à l’éditeur et au processus principal. */
export const qualityLevels = ['bloquant', 'verifier', 'conseil'] as const
export type QualityLevel = typeof qualityLevels[number]

export const qualityThemes = ['Contenu', 'Sciences', 'Lisibilité', 'Voix', 'Sous-titres', 'Droits'] as const
export type QualityTheme = typeof qualityThemes[number]

export const qualityTargets = ['scenes', 'media', 'narration', 'subtitles'] as const
export type QualityTarget = typeof qualityTargets[number]

export interface QualityFinding {
  code: string
  level: QualityLevel
  theme: QualityTheme
  target: QualityTarget
  /** Numéro affiché de la scène, à partir de 1. */
  scene?: number
  sceneId?: string
  title: string
  detail: string
}

/** Points qu’aucun calcul ne remplace. L’ordre est celui de l’écran et du rapport. */
export const humanChecks = [
  ['exactitude', 'J’ai vérifié les définitions, les formules, les unités et les résultats.'],
  ['niveau', 'Le vocabulaire et la progression conviennent au public visé.'],
  ['image', 'J’ai regardé toute la vidéo ou tout l’aperçu. Rien n’est coupé ni masqué.'],
  ['voix', 'J’ai écouté toute la narration. La prononciation est correcte.'],
  ['droits', 'Je peux utiliser les textes, images et sons de ce cours.']
] as const
export type HumanCheckId = typeof humanChecks[number][0]

export interface QualityReview {
  fingerprint: string
  scenes: number
  durationMs: number
  findings: QualityFinding[]
  confirmed: HumanCheckId[]
  reviewer: string
  notes: string
}

export interface QualityRecord extends QualityReview {
  version: 1
  appVersion: string
  validatedAt: string
}
