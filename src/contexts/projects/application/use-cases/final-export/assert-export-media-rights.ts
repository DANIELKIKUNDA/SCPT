import type { RessourceMediaRepository } from '../../../domain/repositories/ressource-media.repository'
import type { ProjetAudiovisuelId } from '../../../domain/value-objects/projet-audiovisuel-id'

const ALLOWED_RIGHTS = new Set(['originale', 'autorisee', 'libre'])

export async function assertExportMediaRights(medias: Pick<RessourceMediaRepository, 'findAll'>, projectId: ProjetAudiovisuelId): Promise<void> {
  const items = await medias.findAll(projectId)
  if (items.some(media => media.droits === 'interdite')) throw new Error('FINAL_EXPORT_MEDIA_FORBIDDEN')
  if (items.some(media => !ALLOWED_RIGHTS.has(media.droits))) throw new Error('FINAL_EXPORT_MEDIA_RIGHTS_UNKNOWN')
  if (items.some(media => !media.isDisponible)) throw new Error('FINAL_EXPORT_MEDIA_UNAVAILABLE')
}
