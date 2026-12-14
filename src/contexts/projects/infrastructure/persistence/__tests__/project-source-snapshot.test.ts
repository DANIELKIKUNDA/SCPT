import Database from 'better-sqlite3'
import { afterEach, describe, expect, it } from 'vitest'
import { mkdtempSync, rmSync } from 'fs'
import { join } from 'path'
import { tmpdir } from 'os'
import { ProjetAudiovisuelId } from '../../../domain/value-objects/projet-audiovisuel-id'
import { createProjectSourceSnapshotService, computeProjectSourceFingerprint } from '../project-source-snapshot'

const roots: string[] = []
const projectId = ProjetAudiovisuelId.from('01J00000000000000000000000')

afterEach(() => {
  while (roots.length) rmSync(roots.pop()!, { recursive: true, force: true })
})

function databasePath(): string {
  const root = mkdtempSync(join(tmpdir(), 'scpt-source-version-'))
  roots.push(root)
  const path = join(root, 'project.sqlite')
  const db = new Database(path)
  db.exec(`
    CREATE TABLE scenes (
      id TEXT PRIMARY KEY, projet_id TEXT, ordre INTEGER, type TEXT,
      titre TEXT, narration_texte TEXT, texte_affiche TEXT, duree_ms INTEGER,
      composition_json TEXT, transition_json TEXT, version INTEGER, media_id TEXT
    );
  `)
  db.close()
  return path
}

describe('ProjectSourceSnapshotService', () => {
  it('starts source version at 1', () => {
    const path = databasePath()
    const service = createProjectSourceSnapshotService(path)
    try {
      expect(service.current(projectId).version.value).toBe(1)
    } finally {
      service.close()
    }
  })

  it('does not increment when the source fingerprint is unchanged', () => {
    const path = databasePath()
    const service = createProjectSourceSnapshotService(path)
    try {
      expect(service.current(projectId).version.value).toBe(1)
      expect(service.current(projectId).version.value).toBe(1)
    } finally {
      service.close()
    }
  })

  it('increments exactly once after source scene content changes', () => {
    const path = databasePath()
    const service = createProjectSourceSnapshotService(path)
    try {
      expect(service.current(projectId).version.value).toBe(1)
      const db = new Database(path)
      db.prepare(`INSERT INTO scenes VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
        'scene-1', projectId.value, 1, 'texte', 'Titre', null, 'Texte', 2000,
        '{"backgroundColor":"#101828","layout":"centered"}',
        '{"type":"fade","durationMs":300}', 1, null
      )
      db.close()
      expect(service.current(projectId).version.value).toBe(2)
      expect(service.current(projectId).version.value).toBe(2)
    } finally {
      service.close()
    }
  })


  it('ignores an empty subtitle placeholder until it contains authored content', () => {
    const path = databasePath()
    const service = createProjectSourceSnapshotService(path)
    try {
      expect(service.current(projectId).version.value).toBe(1)
      const db = new Database(path)
      db.exec(`
        CREATE TABLE subtitle_tracks (
          id TEXT PRIMARY KEY, declinaison_id TEXT, langue TEXT, statut TEXT,
          version_narration INTEGER, created_at TEXT, updated_at TEXT
        );
        CREATE TABLE subtitle_segments (
          id TEXT PRIMARY KEY, track_id TEXT, ordre INTEGER, debut_ms INTEGER,
          fin_ms INTEGER, texte TEXT, position TEXT, style_json TEXT
        );
      `)
      db.prepare('INSERT INTO subtitle_tracks VALUES (?, ?, ?, ?, ?, ?, ?)').run(
        'track-1', 'placeholder', 'fr', 'brouillon', 1, 'old', 'old'
      )
      db.close()
      expect(service.current(projectId).version.value).toBe(1)

      const db2 = new Database(path)
      db2.prepare('INSERT INTO subtitle_segments VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(
        'seg-1', 'track-1', 1, 0, 1000, 'Bonjour', 'bas', null
      )
      db2.close()
      expect(service.current(projectId).version.value).toBe(2)
    } finally {
      service.close()
    }
  })

  it('ignores Phase 8 declination rows when computing the project source', () => {
    const path = databasePath()
    const service = createProjectSourceSnapshotService(path)
    try {
      expect(service.current(projectId).version.value).toBe(1)
      const db = new Database(path)
      db.exec('CREATE TABLE declinaisons (id TEXT PRIMARY KEY, project_id TEXT)')
      db.prepare('INSERT INTO declinaisons VALUES (?, ?)').run('d1', projectId.value)
      db.close()
      expect(service.current(projectId).version.value).toBe(1)
    } finally {
      service.close()
    }
  })

  it('ignores Phase 9 render job progress when computing the project source', () => {
    const path = databasePath()
    const service = createProjectSourceSnapshotService(path)
    try {
      expect(service.current(projectId).version.value).toBe(1)
      const db = new Database(path)
      db.exec('CREATE TABLE render_jobs (id TEXT PRIMARY KEY, project_id TEXT, statut TEXT, progression INTEGER)')
      db.prepare('INSERT INTO render_jobs VALUES (?, ?, ?, ?)').run('r1', projectId.value, 'en_composition', 25)
      db.prepare('UPDATE render_jobs SET progression = ? WHERE id = ?').run(80, 'r1')
      db.close()
      expect(service.current(projectId).version.value).toBe(1)
    } finally {
      service.close()
    }
  })
})

describe('Media rights and audiovisual source versions', () => {
  function mediaDatabase(): string {
    const path = databasePath()
    const db = new Database(path)
    db.exec(`CREATE TABLE ressources_media (
      id TEXT, projet_id TEXT, type TEXT, chemin_relatif TEXT, nom_original TEXT,
      checksum TEXT, taille_octets INTEGER, mime_type TEXT, duree_ms INTEGER,
      largeur INTEGER, hauteur INTEGER, statut TEXT, droits TEXT, version INTEGER, source_media_id TEXT
    )`)
    db.prepare('INSERT INTO ressources_media VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(
      'media-1', projectId.value, 'image', 'media/a.png', 'a.png', 'a'.repeat(64),
      100, 'image/png', null, 800, 600, 'disponible', 'inconnue', 1, null)
    db.close()
    return path
  }

  it('keeps the completed render source version after rights edits and reopening', () => {
    const path = mediaDatabase()
    const first = createProjectSourceSnapshotService(path)
    const before = first.current(projectId)
    first.close()
    const db = new Database(path)
    db.exec("UPDATE ressources_media SET droits = 'originale', version = 2")
    db.close()
    const reopened = createProjectSourceSnapshotService(path)
    try {
      expect(reopened.current(projectId)).toEqual(before)
      const editor = new Database(path)
      editor.exec("UPDATE ressources_media SET checksum = 'changed', version = 3")
      editor.close()
      expect(reopened.current(projectId).version.value).toBe(before.version.value + 1)
    } finally { reopened.close() }
  })

  it('upgrades a matching legacy snapshot without invalidating its render', () => {
    const path = mediaDatabase()
    const initial = createProjectSourceSnapshotService(path)
    initial.current(projectId)
    initial.close()
    const db = new Database(path)
    const legacy = computeProjectSourceFingerprint(db)
    db.prepare('UPDATE project_source_state SET fingerprint = ?, version = 7').run(legacy)
    db.close()
    const service = createProjectSourceSnapshotService(path)
    try {
      expect(service.current(projectId).version.value).toBe(7)
      expect(service.current(projectId).fingerprint).not.toBe(legacy)
    } finally { service.close() }
  })

  it('does not bless an already-obsolete legacy snapshot', () => {
    const path = mediaDatabase()
    const initial = createProjectSourceSnapshotService(path)
    initial.current(projectId)
    initial.close()
    const db = new Database(path)
    db.prepare('UPDATE project_source_state SET fingerprint = ?, version = 7').run(computeProjectSourceFingerprint(db))
    db.exec("UPDATE ressources_media SET checksum = 'modified'")
    db.close()
    const service = createProjectSourceSnapshotService(path)
    try { expect(service.current(projectId).version.value).toBe(8) }
    finally { service.close() }
  })
})
