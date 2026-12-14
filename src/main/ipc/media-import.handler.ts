/**
 * Phase 4 — Media import IPC handler.
 * Detects file type, computes checksum, copies file, extracts metadata,
 * generates thumbnails, and persists the RessourceMedia record.
 */
import { randomUUID } from 'node:crypto'
import { copyFile, mkdir, rename, rm, stat } from 'node:fs/promises'
import { sha256File } from '../reliability/project-backup'
import { join, basename } from 'node:path'
import { app } from 'electron'
import { fileTypeFromFile } from 'file-type'
import sharp from 'sharp'
import { getProjectMediaDir } from '../persistence/media-filesystem'

export interface MediaImportResult {
  id: string
  type: string
  cheminRelatif: string
  nomOriginal: string
  checksum: string
  tailleOctets: number
  mimeType: string
  largeur: number | null
  hauteur: number | null
  dureeMs: number | null
  statut: string
  thumbnailPath: string | null
}

/**
 * Full import pipeline for a media file.
 * @param sourcePath - absolute path to the user's file
 * @param projectId - ULID of the target project
 * @returns MediaImportResult with metadata and thumbnail path
 */
export async function executeMediaImport(
  sourcePath: string,
  projectId: string
): Promise<MediaImportResult> {
  const source = await stat(sourcePath)
  if (!source.isFile() || source.size === 0 || source.size > 4 * 1024 ** 3) {
    throw new Error('Sélectionnez un fichier non vide de 4 Go maximum.')
  }
  const projectDir = join(app.getPath('userData'), 'projects', projectId)
  const mediaDir = getProjectMediaDir(projectDir)
  await mkdir(mediaDir, { recursive: true })
  const token = randomUUID()
  const tempDir = join(projectDir, 'temp')
  await mkdir(tempDir, { recursive: true })
  const temporary = join(tempDir, token)
  // Inspect the project copy so the recorded checksum and type describe the same bytes.
  let typeResult
  let checksum: string
  let safeName: string
  let destPath: string
  let size: number
  try {
    await copyFile(sourcePath, temporary)
    size = (await stat(temporary)).size
    if (size > 4 * 1024 ** 3) throw new Error('Le fichier dépasse 4 Go.')
    typeResult = await fileTypeFromFile(temporary)
    if (!typeResult) throw new Error('Le format du fichier sélectionné est inconnu.')
    checksum = await sha256File(temporary)
    safeName = `import-${token}.${typeResult.ext}`
    destPath = join(mediaDir, safeName)
    await rename(temporary, destPath)
  } finally {
    await rm(temporary, { force: true })
  }
  const mediaType = mapMimeToMediaType(typeResult.mime)
  const cheminRelatif = 'media/source/' + safeName

  // 5. Extract metadata (images)
  let largeur: number | null = null
  let hauteur: number | null = null
  let thumbnailPath: string | null = null

  if (['image', 'logo'].includes(mediaType)) {
    try {
      const meta = await sharp(destPath).metadata()
      largeur = meta.width ?? null
      hauteur = meta.height ?? null

      // 6. Generate thumbnail
      const thumbDir = join(mediaDir, '..', 'thumbnails')
      await mkdir(thumbDir, { recursive: true })
      const thumbDest = join(thumbDir, safeName.replace(/\.\w+$/, '_thumb.jpg'))
      await sharp(destPath).resize(256, 256, { fit: 'inside' }).jpeg({ quality: 80 }).toFile(thumbDest)
      thumbnailPath = thumbDest
    } catch (err) {
      // Thumbnail failure must not destroy the source
      console.error('Thumbnail generation failed:', err)
    }
  }

  // Build result
  return {
    id: '', // will be set by caller after persistence
    type: mediaType,
    cheminRelatif,
    nomOriginal: basename(sourcePath),
    checksum,
    tailleOctets: size,
    mimeType: typeResult.mime,
    largeur,
    hauteur,
    dureeMs: null,
    statut: 'disponible',
    thumbnailPath
  }
}

function mapMimeToMediaType(mime: string): string {
  if (mime.startsWith('image/')) {
    if (mime.includes('svg') || mime.includes('icon')) return 'logo'
    return 'image'
  }
  if (mime.startsWith('video/')) return 'video'
  if (mime.startsWith('audio/')) return 'audio'
  return 'document'
}