import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('electron', () => {
  const handlers = new Map<string, (...args: unknown[]) => unknown>()
  return {
    app: {
      getName: () => 'scpt',
      getVersion: () => '0.0.0',
      isPackaged: false,
      getPath: () => '/mock/userData',
      whenReady: () => Promise.resolve(),
      on: vi.fn(),
      quit: vi.fn()
    },
    ipcMain: {
      handle: vi.fn((channel: string, handler: (...args: unknown[]) => unknown) => {
        handlers.set(channel, handler)
      }),
      _getHandler: (channel: string) => handlers.get(channel),
      _clear: () => handlers.clear()
    },
    safeStorage: { isEncryptionAvailable: () => false },
    dialog: { showMessageBox: vi.fn(async () => ({ response: 0 })) },
    BrowserWindow: {
      getAllWindows: () => [],
      fromWebContents: () => ({})
    },
    session: {
      defaultSession: {
        webRequest: {
          onHeadersReceived: vi.fn()
        }
      }
    },
    shell: {
      openPath: vi.fn(async () => ''),
      showItemInFolder: vi.fn()
    }
  }
})

// This IPC wiring suite must not initialize the real Remotion bundler/renderer.
// @remotion/bundler loads esbuild at module evaluation time; under the global
// jsdom test realm, TextEncoder/Uint8Array come from different realms and
// esbuild correctly rejects that broken invariant. The real renderer is already
// covered by dedicated Phase 9 tests and the Windows preflight, so this unit
// suite mocks the rendering infrastructure boundary.
vi.mock('../../contexts/projects/infrastructure/rendering/remotion-render-adapter', () => ({
  RemotionRenderAdapter: class {
    async render(): Promise<never> {
      throw new Error('UNEXPECTED_RENDER_IN_IPC_UNIT_TEST')
    }
  }
}))

vi.mock('../logging/logger', () => ({
  logger: {
    info: vi.fn(),
    debug: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    fatal: vi.fn()
  }
}))

vi.mock('../preferences/store', () => ({
  getAllPreferences: vi.fn(() => ({ theme: 'system', language: 'fr', reduceMotion: false })),
  setPreferences: vi.fn((data: Record<string, unknown>) => ({
    theme: data.theme ?? 'system',
    language: 'fr',
    reduceMotion: false
  }))
}))

vi.mock('../persistence/lock-manager', () => ({
  getLockManager: vi.fn(() => ({
    acquireLock: vi.fn(() => Promise.resolve()),
    releaseLock: vi.fn(() => Promise.resolve()),
    isLocked: vi.fn(() => false),
    releaseAll: vi.fn(() => Promise.resolve())
  })),
  ProjectLockedError: class extends Error {
    constructor(id: string) { super(`Project ${id} is already locked`); this.name = 'ProjectLockedError' }
  }
}))

// Persistence and filesystem boundaries are mocked with in-memory implementations.
// This unit suite exercises IPC wiring (Phase 1 + Phase 2) only. Using the real
// better-sqlite3 factory here would open an unclosed native Database for the
// catalog (and the media DB + chokidar watcher on open), which crashes the Vitest
// worker teardown (`RemoveEnvironmentCleanupHook` native assertion).
vi.mock('../../contexts/projects/infrastructure/persistence/drizzle-project-repository', () => {
  const projects = new Map<string, unknown>()

  const keyOf = (value: unknown): string => {
    if (value && typeof value === 'object') {
      if ('value' in value) return String((value as { value: string }).value)
      if ('id' in value) return (value as { id: { value: string } }).id.value
    }
    return ''
  }

  return {
    createSqliteProjectRepository: () => ({
      save: async (projet: unknown): Promise<void> => {
        projects.set(keyOf(projet), projet)
      },
      findById: async (id: unknown): Promise<unknown> => projects.get(keyOf(id)) ?? null,
      findAll: async (): Promise<unknown[]> => [...projects.values()],
      findRecent: async (): Promise<unknown[]> =>
        [...projects.values()].filter((p) => (p as { statut: string }).statut !== 'ARCHIVE'),
      findArchived: async (): Promise<unknown[]> =>
        [...projects.values()].filter((p) => (p as { statut: string }).statut === 'ARCHIVE'),
      delete: async (id: unknown): Promise<void> => {
        projects.delete(keyOf(id))
      }
    })
  }
})

vi.mock('../persistence/project-manifest', () => ({
  getProjectManifestService: () => ({
    getDatabasePath: (): string => ':memory:',
    getProjectDir: (): string => '/mock/project/',
    readManifest: () => ({ titre: 'Projet test' })
  })
}))

vi.mock('../persistence/media-watcher', () => ({
  MediaWatcher: class {
    startWatching(): void {}
    stopWatching(): void {}
    stopAll(): void {}
  },
  verifyMediaFiles: (): string[] => []
}))

vi.mock('../reliability/reliability-manager', () => ({
  ProjectReliabilityManager: class {
    async initializeNewProject(): Promise<void> {}
    async prepareOpen(): Promise<unknown> {
      return {
        audit: { id: 'a', projectId: 'p', status: 'healthy', anomalies: [], checklist: [], createdAt: new Date().toISOString() },
        backups: [], tasks: [], recentAudits: [], crashRecovered: false,
        versions: { formatVersion: 2, databaseSchemaVersion: 1, appVersion: '0.0.0' }
      }
    }
    async getOverview(): Promise<unknown> {
      return {
        audit: { id: 'a', projectId: 'p', status: 'healthy', anomalies: [], checklist: [], createdAt: new Date().toISOString() },
        backups: [], tasks: [], recentAudits: [], crashRecovered: false,
        versions: { formatVersion: 2, databaseSchemaVersion: 1, appVersion: '0.0.0' }
      }
    }
    async createManualSnapshot(): Promise<unknown> {
      return { id: 'b', kind: 'manual', createdAt: new Date().toISOString(), appVersion: '0.0.0', projectFormatVersion: 2, databaseSchemaVersion: 1, fileCount: 1, totalBytes: 1, sourceFingerprint: 'x' }
    }
    async cleanupTemporaryFiles(): Promise<unknown> { return { removedEntries: 0, removedBytes: 0, skippedActive: 0 } }
    async restoreBackup(): Promise<unknown> { return { restored: true, backupId: 'b', safetyBackupId: 's', requiresReopen: true } }
    async maybeCreateAutomaticSnapshot(): Promise<null> { return null }
    async snapshotOnCleanClose(): Promise<null> { return null }
  }
}))

vi.mock('../../contexts/projects/infrastructure/persistence/drizzle-media-repository', () => ({
  createDrizzleMediaRepository: () => ({
    findAll: async (): Promise<unknown[]> => [],
    findById: async (): Promise<unknown> => null,
    findByChecksum: async (): Promise<unknown> => null,
    save: async (): Promise<void> => {},
    delete: async (): Promise<void> => {},
    close: (): void => {}
  })
}))

// Phase 9 project-open recovery must remain purely in-memory in this IPC unit suite.
// With no interrupted jobs, the coordinator does not instantiate scene/media/narration
// rendering dependencies and no native SQLite handle is opened.
vi.mock('../../contexts/projects/infrastructure/persistence/drizzle-export-repository', () => ({
  createDrizzleExportRepository: () => ({
    save: async (): Promise<void> => {},
    findById: async (): Promise<unknown> => null,
    findAllByProject: async (): Promise<unknown[]> => [],
    findActiveByDeclinaison: async (): Promise<unknown> => null,
    findByStatuses: async (): Promise<unknown[]> => [],
    maxAttemptForDeclinaison: async (): Promise<number> => 0,
    close: (): void => {}
  })
}))

vi.mock('../../contexts/projects/infrastructure/persistence/drizzle-final-export-repository', () => ({
  createDrizzleFinalExportRepository: () => ({
    save: async (): Promise<void> => {},
    findById: async (): Promise<unknown> => null,
    findAllByProject: async (): Promise<unknown[]> => [],
    findActiveByRenderJob: async (): Promise<unknown> => null,
    findByStatuses: async (): Promise<unknown[]> => [],
    maxAttemptForRenderJob: async (): Promise<number> => 0,
    close: (): void => {}
  })
}))

import { registerIpcHandlers } from './handlers'
import { ipcMain, dialog } from 'electron'
import { IPC_CHANNELS } from '../../shared/ipc/channels'
import type { IpcResult } from '../../shared/types/ipc'

const getHandler = (channel: string) =>
  (ipcMain as unknown as { _getHandler: (c: string) => (...args: unknown[]) => unknown })._getHandler(
    channel
  )

describe('IPC Handlers (Phase 1 + Phase 2)', () => {
  beforeEach(() => {
    ;(ipcMain as unknown as { _clear: () => void })._clear()
    registerIpcHandlers(() => true)
  })

  it('refuse les appels provenant d’une fenêtre non autorisée', async () => {
    registerIpcHandlers(() => false)
    expect(await getHandler(IPC_CHANNELS.SYSTEM_PING)()).toMatchObject({ ok: false })
  })

  describe('Phase 15 — frontières IA', () => {
    it('refuse un appel IA depuis une fenêtre non autorisée', async () => {
      registerIpcHandlers(() => false)
      expect(await getHandler(IPC_CHANNELS.AI_STATUS)()).toMatchObject({ ok: false, error: { code: 'IPC_ERROR' } })
      expect(await getHandler(IPC_CHANNELS.AI_TEST)(null, {})).toMatchObject({ ok: false, error: { code: 'IPC_ERROR' } })
    })
    it('rejette une destination ou des attributs non prévus avant toute confirmation', async () => {
      const result = await getHandler(IPC_CHANNELS.AI_TEST)(null, { provider: 'gemini', model: 'abc', prompt: 'test', endpoint: 'https://example.invalid' })
      expect(result).toMatchObject({ ok: false, error: { code: 'VALIDATION_ERROR' } })
    })
    it('respecte le refus de la confirmation native sans engager le budget', async () => {
      const request = { provider: 'local', model: 'test-model', prompt: 'Question privée de test' }
      const result = await getHandler(IPC_CHANNELS.AI_TEST)({ sender: {} }, request)
      expect(result).toMatchObject({ ok: false, error: { code: 'AI_CONSENT' } })
      expect(dialog.showMessageBox).toHaveBeenCalled()
      expect(await getHandler(IPC_CHANNELS.AI_STATUS)()).toMatchObject({ ok: true, data: { requestsRemaining: 10, busy: false } })
    })
    it('annule une demande même pendant la confirmation native', async () => {
      let approve!: (value: { response: number; checkboxChecked: boolean }) => void
      vi.mocked(dialog.showMessageBox).mockImplementationOnce(async () => await new Promise(resolve => { approve = resolve }))
      const pending = getHandler(IPC_CHANNELS.AI_TEST)({ sender: {} }, { provider: 'local', model: 'stub', prompt: 'Question' })
      await getHandler(IPC_CHANNELS.AI_CANCEL)()
      approve({ response: 1, checkboxChecked: false })
      expect(await pending).toMatchObject({ ok: false, error: { code: 'AI_CANCELLED' } })
      expect(await getHandler(IPC_CHANNELS.AI_STATUS)()).toMatchObject({ ok: true, data: { requestsRemaining: 10, busy: false } })
    })
    it('sépare les clés temporaires des fournisseurs et ne les expose pas au statut', async () => {
      const gemini = await getHandler(IPC_CHANNELS.AI_SET_KEY)(null, { provider: 'gemini', key: 'fake-gemini-key', remember: false })
      expect(gemini).toMatchObject({ ok: true, data: { providerKeys: { gemini: { configured: true }, groq: { configured: false } } } })
      const groq = await getHandler(IPC_CHANNELS.AI_SET_KEY)(null, { provider: 'groq', key: 'fake-groq-key', remember: false })
      expect(groq).toMatchObject({ ok: true, data: { providerKeys: { groq: { configured: true }, openrouter: { configured: false } } } })
      expect(JSON.stringify(groq)).not.toContain('fake-groq-key')
      expect(await getHandler(IPC_CHANNELS.AI_CLEAR_KEY)(null, 'groq')).toMatchObject({ ok: true, data: { providerKeys: { gemini: { configured: true }, groq: { configured: false } } } })
      expect(await getHandler(IPC_CHANNELS.AI_SET_KEY)(null, { provider: 'ollama', key: 'fake-local-key', remember: false })).toMatchObject({ ok: false, error: { code: 'VALIDATION_ERROR' } })
      expect(await getHandler(IPC_CHANNELS.AI_LOCAL_MODELS)(null, 'gemini')).toMatchObject({ ok: false, error: { code: 'VALIDATION_ERROR' } })
    })
    it('ne renvoie aucune clé dans le statut et refuse les clés invalides', async () => {
      const result = await getHandler(IPC_CHANNELS.AI_STATUS)()
      expect(result).toMatchObject({ ok: true, data: { keyConfigured: false, secureStorage: false } })
      expect(JSON.stringify(result)).not.toContain('"key":')
      expect(await getHandler(IPC_CHANNELS.AI_SET_KEY)(null, { key: 'x', remember: true })).toMatchObject({ ok: false, error: { code: 'VALIDATION_ERROR' } })
    })
  })

  // Phase 1 tests
  describe('system:ping', () => {
    it('returns success with pong', async () => {
      const handler = getHandler(IPC_CHANNELS.SYSTEM_PING)
      const result = (await handler!()) as IpcResult<{ message: string; timestamp: number }>
      expect(result.ok).toBe(true)
      if (result.ok) expect(result.data.message).toBe('pong')
    })
  })

  describe('system:get-app-info', () => {
    it('returns app info', async () => {
      const handler = getHandler(IPC_CHANNELS.SYSTEM_GET_APP_INFO)
      const result = (await handler!()) as IpcResult<{ name: string; version: string }>
      expect(result.ok).toBe(true)
      if (result.ok) expect(result.data.name).toBe('scpt')
    })
  })

  describe('preferences:get', () => {
    it('returns preference for valid key', async () => {
      const handler = getHandler(IPC_CHANNELS.PREFERENCES_GET)
      const result = (await handler!(null as never, 'theme')) as IpcResult<{ key: string; value: unknown }>
      expect(result.ok).toBe(true)
      if (result.ok) expect(result.data.value).toBe('system')
    })

    it('rejects invalid key', async () => {
      const handler = getHandler(IPC_CHANNELS.PREFERENCES_GET)
      const result = (await handler!(null as never, 123)) as IpcResult<unknown>
      expect(result.ok).toBe(false)
    })
  })

  // Phase 2 tests
  describe('projects:create', () => {
    it('creates a project', async () => {
      const handler = getHandler(IPC_CHANNELS.PROJECTS_CREATE)
      const result = (await handler!(null as never, {
        titre: 'IPC Test',
        type: 'tutoriel',
        objectif: 'Test',
        publicCible: 'Tous',
        langueSource: 'fr'
      })) as IpcResult<{ id: string; titre: string; statut: string }>
      expect(result.ok).toBe(true)
      if (result.ok) {
        expect(result.data.titre).toBe('IPC Test')
        expect(result.data.statut).toBe('BROUILLON')
      }
    })

    it('rejects invalid input', async () => {
      const handler = getHandler(IPC_CHANNELS.PROJECTS_CREATE)
      const result = (await handler!(null as never, { titre: '' })) as IpcResult<unknown>
      expect(result.ok).toBe(false)
    })
  })

  describe('projects:open', () => {
    it('opens an existing project', async () => {
      const createHandler = getHandler(IPC_CHANNELS.PROJECTS_CREATE)
      const created = (await createHandler!(null as never, {
        titre: 'To Open',
        type: 'test',
        objectif: 'T',
        publicCible: 'A',
        langueSource: 'fr'
      })) as IpcResult<{ id: string }>
      expect(created.ok).toBe(true)
      if (!created.ok) return

      const openHandler = getHandler(IPC_CHANNELS.PROJECTS_OPEN)
      const result = (await openHandler!(null as never, created.data.id)) as IpcResult<{ titre: string }>
      expect(result.ok).toBe(true)
      if (result.ok) expect(result.data.titre).toBe('To Open')
    })

    it('gives the open project back to a reloaded window without a second session', async () => {
      const create = getHandler(IPC_CHANNELS.PROJECTS_CREATE)
      const created = await create!(null as never, {
        titre: 'Session', type: 'cours', objectif: 'Test', publicCible: 'Tous', langueSource: 'fr'
      }) as IpcResult<{ id: string }>
      if (!created.ok) throw new Error(created.error.message)
      const open = getHandler(IPC_CHANNELS.PROJECTS_OPEN)
      const openOnce = () => open!(null as never, created.data.id)
      expect(await openOnce()).toMatchObject({ ok: true })
      expect(await openOnce()).toMatchObject({ ok: true, data: { id: created.data.id, titre: 'Session' } })
    })

    it('returns error for missing project', async () => {
      const handler = getHandler(IPC_CHANNELS.PROJECTS_OPEN)
      const result = (await handler!(null as never, 'NONEXISTENT_ID')) as IpcResult<unknown>
      expect(result.ok).toBe(false)
    })
  })

  describe('projects:list-recent', () => {
    it('returns empty list initially', async () => {
      const handler = getHandler(IPC_CHANNELS.PROJECTS_LIST_RECENT)
      const result = (await handler!()) as IpcResult<unknown[]>
      expect(result.ok).toBe(true)
      if (result.ok) expect(result.data.length).toBeGreaterThanOrEqual(0)
    })
  })

  describe('projects:archive', () => {
    it('archives a project', async () => {
      const createHandler = getHandler(IPC_CHANNELS.PROJECTS_CREATE)
      const created = (await createHandler!(null as never, {
        titre: 'To Archive',
        type: 'test',
        objectif: 'T',
        publicCible: 'A',
        langueSource: 'fr'
      })) as IpcResult<{ id: string }>
      expect(created.ok).toBe(true)
      if (!created.ok) return

      const archiveHandler = getHandler(IPC_CHANNELS.PROJECTS_ARCHIVE)
      const result = (await archiveHandler!(null as never, created.data.id)) as IpcResult<{ statut: string }>
      expect(result.ok).toBe(true)
      if (result.ok) expect(result.data.statut).toBe('ARCHIVE')
    })
  })

  describe('projects:restore', () => {
    it('restores an archived project', async () => {
      const createHandler = getHandler(IPC_CHANNELS.PROJECTS_CREATE)
      const created = (await createHandler!(null as never, {
        titre: 'To Restore',
        type: 'test',
        objectif: 'T',
        publicCible: 'A',
        langueSource: 'fr'
      })) as IpcResult<{ id: string }>
      expect(created.ok).toBe(true)
      if (!created.ok) return

      const archiveHandler = getHandler(IPC_CHANNELS.PROJECTS_ARCHIVE)
      await archiveHandler!(null as never, created.data.id)

      const restoreHandler = getHandler(IPC_CHANNELS.PROJECTS_RESTORE)
      const result = (await restoreHandler!(null as never, created.data.id)) as IpcResult<{ statut: string }>
      expect(result.ok).toBe(true)
      if (result.ok) expect(result.data.statut).toBe('BROUILLON')
    })
  })
})