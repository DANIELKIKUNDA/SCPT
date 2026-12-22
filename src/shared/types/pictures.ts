export interface PictureCandidate {
  id: string
  title: string
  /** Mention à garder à l’écran : auteur, licence, provenance. */
  credit: string
  license: string
  page?: string
  /** Vignette transmise en données : la fenêtre ne contacte aucun site. */
  preview: string
  shareAlike?: boolean
}
export interface PictureAiStatus { configured: boolean; persisted: boolean; secure: boolean }
export type PictureStyle = 'photo' | 'dessin' | 'laboratoire' | 'histoire'
export interface PictureAiInput { prompt: string; style: PictureStyle }
export interface PictureSaved { mediaId: string; name: string; credit: string }
