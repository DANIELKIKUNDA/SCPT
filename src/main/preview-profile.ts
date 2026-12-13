import { app } from 'electron'
import { mkdirSync } from 'node:fs'
import { previewUserData, PREVIEW_NAME } from './preview-path'
export { PREVIEW_APP_ID } from './preview-path'

// The first import in main/index: configure isolation before any module captures
// app.getPath('userData') for preferences, catalogue, keys or project paths.
const profile = previewUserData(app.getPath('appData'), app.commandLine.getSwitchValue('user-data-dir'), process.platform)
app.setName(PREVIEW_NAME)
mkdirSync(profile, { recursive: true })
app.setPath('userData', profile)
