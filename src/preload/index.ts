import { contextBridge, ipcRenderer } from 'electron'
import { IPC_CHANNELS } from '../shared/ipc/channels'
import type { ElectronAPI } from '../shared/types/electron-api'

const electronAPI: ElectronAPI = {
  aiStatus: () => ipcRenderer.invoke(IPC_CHANNELS.AI_STATUS),
  aiSetKey: (input) => ipcRenderer.invoke(IPC_CHANNELS.AI_SET_KEY, input),
  aiClearKey: () => ipcRenderer.invoke(IPC_CHANNELS.AI_CLEAR_KEY),
  aiTest: (input) => ipcRenderer.invoke(IPC_CHANNELS.AI_TEST, input),
  aiCancel: () => ipcRenderer.invoke(IPC_CHANNELS.AI_CANCEL),
  systemPing: () => ipcRenderer.invoke(IPC_CHANNELS.SYSTEM_PING),
  onMenuCommand: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, command: unknown): void => {
      if (command === 'new-project' || command === 'projects' || command === 'save') callback(command)
    }
    ipcRenderer.on('scpt:menu-command', listener)
    return () => ipcRenderer.removeListener('scpt:menu-command', listener)
  },
  systemResetView: () => ipcRenderer.invoke(IPC_CHANNELS.SYSTEM_RESET_VIEW),
  systemGetAppInfo: () => ipcRenderer.invoke(IPC_CHANNELS.SYSTEM_GET_APP_INFO),
  preferencesGet: (key) => ipcRenderer.invoke(IPC_CHANNELS.PREFERENCES_GET, key),
  preferencesSet: (data) => ipcRenderer.invoke(IPC_CHANNELS.PREFERENCES_SET, data),
  projectsCreate: (input) => ipcRenderer.invoke(IPC_CHANNELS.PROJECTS_CREATE, input),
  projectsOpen: (projectId) => ipcRenderer.invoke(IPC_CHANNELS.PROJECTS_OPEN, projectId),
  projectsClose: (projectId) => ipcRenderer.invoke(IPC_CHANNELS.PROJECTS_CLOSE, projectId),
  projectsListRecent: () => ipcRenderer.invoke(IPC_CHANNELS.PROJECTS_LIST_RECENT),
  projectsArchive: (projectId) => ipcRenderer.invoke(IPC_CHANNELS.PROJECTS_ARCHIVE, projectId),
  projectsRestore: (projectId) => ipcRenderer.invoke(IPC_CHANNELS.PROJECTS_RESTORE, projectId),
  scenesLoadSequence: (projectId) => ipcRenderer.invoke(IPC_CHANNELS.SCENES_LOAD_SEQUENCE, projectId),
  scenesCreate: (input) => ipcRenderer.invoke(IPC_CHANNELS.SCENES_CREATE, input),
  scenesUpdate: (input) => ipcRenderer.invoke(IPC_CHANNELS.SCENES_UPDATE, input),
  scenesDelete: (input) => ipcRenderer.invoke(IPC_CHANNELS.SCENES_DELETE, input),
  scenesDuplicate: (input) => ipcRenderer.invoke(IPC_CHANNELS.SCENES_DUPLICATE, input),
  scenesReorder: (input) => ipcRenderer.invoke(IPC_CHANNELS.SCENES_REORDER, input),
  mediaImport: (input) => ipcRenderer.invoke(IPC_CHANNELS.MEDIA_IMPORT, input),
  mediaList: (projectId) => ipcRenderer.invoke(IPC_CHANNELS.MEDIA_LIST, projectId),
  mediaAssociate: (input) => ipcRenderer.invoke(IPC_CHANNELS.MEDIA_ASSOCIATE, input),
  mediaMarkMissing: (input) => ipcRenderer.invoke(IPC_CHANNELS.MEDIA_MARK_MISSING, input),
  mediaReplace: (input) => ipcRenderer.invoke(IPC_CHANNELS.MEDIA_REPLACE, input),
  mediaUpdateRights: (input) => ipcRenderer.invoke(IPC_CHANNELS.MEDIA_UPDATE_RIGHTS, input),
  narrationGet: (input) => ipcRenderer.invoke(IPC_CHANNELS.NARRATION_GET, input),
  narrationGenerate: (input) => ipcRenderer.invoke(IPC_CHANNELS.NARRATION_GENERATE, input),
  narrationImport: (input) => ipcRenderer.invoke(IPC_CHANNELS.NARRATION_IMPORT, input),
  narrationSelectFinal: (input) => ipcRenderer.invoke(IPC_CHANNELS.NARRATION_SELECT_FINAL, input),
  narrationReadAudio: (input) => ipcRenderer.invoke(IPC_CHANNELS.NARRATION_READ_AUDIO, input),
  narrationCancel: (projectId) => ipcRenderer.invoke(IPC_CHANNELS.NARRATION_CANCEL, projectId),
  subtitlesGet: (input) => ipcRenderer.invoke(IPC_CHANNELS.SUBTITLES_GET, input),
  subtitlesSynchronize: (input) => ipcRenderer.invoke(IPC_CHANNELS.SUBTITLES_SYNCHRONIZE, input),
  subtitlesUpdateSegment: (input) => ipcRenderer.invoke(IPC_CHANNELS.SUBTITLES_UPDATE_SEGMENT, input),
  subtitlesAddSegment: (input) => ipcRenderer.invoke(IPC_CHANNELS.SUBTITLES_ADD_SEGMENT, input),
  subtitlesDeleteSegment: (input) => ipcRenderer.invoke(IPC_CHANNELS.SUBTITLES_DELETE_SEGMENT, input),
  subtitlesValidate: (projectId) => ipcRenderer.invoke(IPC_CHANNELS.SUBTITLES_VALIDATE, projectId),
  subtitlesExport: (input) => ipcRenderer.invoke(IPC_CHANNELS.SUBTITLES_EXPORT, input),
  declinaisonsList: (projectId) => ipcRenderer.invoke(IPC_CHANNELS.DECLINAISONS_LIST, projectId),
  declinaisonsCreate: (input) => ipcRenderer.invoke(IPC_CHANNELS.DECLINAISONS_CREATE, input),
  declinaisonsSetOverride: (input) => ipcRenderer.invoke(IPC_CHANNELS.DECLINAISONS_SET_OVERRIDE, input),
  declinaisonsRemoveOverride: (input) => ipcRenderer.invoke(IPC_CHANNELS.DECLINAISONS_REMOVE_OVERRIDE, input),
  declinaisonsValidate: (input) => ipcRenderer.invoke(IPC_CHANNELS.DECLINAISONS_VALIDATE, input),
  declinaisonsMarkReady: (input) => ipcRenderer.invoke(IPC_CHANNELS.DECLINAISONS_MARK_READY, input),
  renderList: (projectId) => ipcRenderer.invoke(IPC_CHANNELS.RENDER_LIST, projectId),
  renderStart: (input) => ipcRenderer.invoke(IPC_CHANNELS.RENDER_START, input),
  renderCancel: (input) => ipcRenderer.invoke(IPC_CHANNELS.RENDER_CANCEL, input),
  renderRetry: (input) => ipcRenderer.invoke(IPC_CHANNELS.RENDER_RETRY, input),
  renderReadLog: (input) => ipcRenderer.invoke(IPC_CHANNELS.RENDER_READ_LOG, input),
  finalExportList: (projectId) => ipcRenderer.invoke(IPC_CHANNELS.FINAL_EXPORT_LIST, projectId),
  finalExportStart: (input) => ipcRenderer.invoke(IPC_CHANNELS.FINAL_EXPORT_START, input),
  finalExportCancel: (input) => ipcRenderer.invoke(IPC_CHANNELS.FINAL_EXPORT_CANCEL, input),
  finalExportRetry: (input) => ipcRenderer.invoke(IPC_CHANNELS.FINAL_EXPORT_RETRY, input),
  finalExportReadLog: (input) => ipcRenderer.invoke(IPC_CHANNELS.FINAL_EXPORT_READ_LOG, input),
  finalExportOpenFile: (input) => ipcRenderer.invoke(IPC_CHANNELS.FINAL_EXPORT_OPEN_FILE, input),
  finalExportShowInFolder: (input) => ipcRenderer.invoke(IPC_CHANNELS.FINAL_EXPORT_SHOW_IN_FOLDER, input),
  reliabilityOverview: (projectId) => ipcRenderer.invoke(IPC_CHANNELS.RELIABILITY_OVERVIEW, projectId),
  reliabilityRunAudit: (projectId) => ipcRenderer.invoke(IPC_CHANNELS.RELIABILITY_RUN_AUDIT, projectId),
  reliabilityCreateBackup: (projectId) => ipcRenderer.invoke(IPC_CHANNELS.RELIABILITY_CREATE_BACKUP, projectId),
  reliabilityRestoreBackup: (input) => ipcRenderer.invoke(IPC_CHANNELS.RELIABILITY_RESTORE_BACKUP, input),
  reliabilityCleanTemp: (projectId) => ipcRenderer.invoke(IPC_CHANNELS.RELIABILITY_CLEAN_TEMP, projectId)
}

contextBridge.exposeInMainWorld('electronAPI', electronAPI)
