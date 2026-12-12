import type { IpcResult } from '../../../shared/types/ipc'

const diagnostics: Record<string, string> = {
  RENDER_BROWSER_UNAVAILABLE: 'Le rendu nécessite un navigateur Chrome installé sur cet ordinateur.',
  RENDER_ENGINE_MISSING: 'Le moteur de rendu est incomplet. Réinstallez SCPT.',
  RENDER_ENTRY_POINT_MISSING: 'La composition vidéo est absente. Réinstallez SCPT.',
  FFMPEG_NOT_FOUND: 'FFmpeg est introuvable. Réinstallez SCPT pour exporter le MP4.',
  FFPROBE_NOT_FOUND: 'FFprobe est introuvable. Réinstallez SCPT pour vérifier le MP4.',
  FINAL_EXPORT_DISK_SPACE_INSUFFICIENT: 'Libérez de l’espace sur le disque du projet puis relancez l’export.',
  FINAL_EXPORT_INPUT_MISSING: 'Un fichier source est absent. Vérifiez les médias dans Fiabilité.',
  BACKUP_INVENTORY_MISMATCH: 'La sauvegarde est incomplète. Choisissez une autre sauvegarde.',
  BACKUP_FILE_CHECKSUM_MISMATCH: 'Un fichier de sauvegarde a changé. Choisissez une autre sauvegarde.',
  PROJECT_FORMAT_NEWER_THAN_APP: 'Ce projet nécessite une version plus récente de SCPT.'
}

export function describeDiagnostic(message: string): string {
  return diagnostics[message] ?? message
}

export function unwrapIpc<T>(result: IpcResult<T>): T {
  if (result.ok) return result.data
  throw new Error(describeDiagnostic(result.error.message))
}
