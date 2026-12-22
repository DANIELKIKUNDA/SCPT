import { session } from 'electron'

let microphone = false
/** Le micro s’ouvre seulement pendant l’enregistrement demandé dans « Créer ma voix ». */
export function allowMicrophone(open: boolean): void { microphone = open }

/** Sans règle, Electron accepte toutes les demandes. Ici tout est refusé, sauf le micro au moment voulu. */
export function permitted(permission: string, details: object, open: boolean): boolean {
  if (permission !== 'media' || !open) return false
  const { mediaTypes, mediaType } = details as { mediaTypes?: string[]; mediaType?: string }
  const kinds = mediaTypes ?? (mediaType ? [mediaType] : [])
  return kinds.length > 0 && kinds.every(kind => kind === 'audio')
}
export function configurePermissions(): void {
  session.defaultSession.setPermissionRequestHandler((_contents, permission, callback, details) => callback(permitted(permission, details, microphone)))
  session.defaultSession.setPermissionCheckHandler((_contents, permission, _origin, details) => permitted(permission, details, microphone))
}
