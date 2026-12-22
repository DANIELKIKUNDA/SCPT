export type UpdateState =
  | { phase: 'indisponible' | 'a-jour' | 'recherche'; version: string }
  | { phase: 'a-demander'; version: string; next: string; megabytes: number }
  | { phase: 'telechargement'; version: string; next: string; percent: number; megabytes: number }
  | { phase: 'prete'; version: string; next: string; megabytes: number }
  | { phase: 'erreur'; version: string; message: string }
