import { posix, win32 } from 'node:path'
export const PREVIEW_NAME = 'SCPT V2 Preview'
export const PREVIEW_APP_ID = 'com.scpt.v2.preview'
export const PREVIEW_DATA_DIRECTORY = 'SCPT-V2-Preview'

export function previewUserData(appData: string, requested: string, platform: NodeJS.Platform): string {
  const paths = platform === 'win32' ? win32 : posix
  const isolated = paths.join(appData, PREVIEW_DATA_DIRECTORY)
  const key = (value: string): string => {
    const resolved = paths.resolve(value)
    return platform === 'win32' ? resolved.toLowerCase() : resolved
  }
  if (!requested || !paths.isAbsolute(requested)) return isolated
  const requestedKey = key(requested)
  const stable = ['SCPT', 'scpt'].map(name => key(paths.join(appData, name)))
  const electronDefault = ['SCPT V2 Preview', 'scpt-v2-preview'].map(name => key(paths.join(appData, name)))
  if (electronDefault.includes(requestedKey) || stable.some(dir => requestedKey === dir || requestedKey.startsWith(dir + paths.sep) || dir.startsWith(requestedKey + paths.sep))) return isolated
  return paths.resolve(requested)
}
