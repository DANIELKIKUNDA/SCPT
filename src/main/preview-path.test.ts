import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { previewUserData, PREVIEW_APP_ID } from './preview-path'
const base = 'C:\\Users\\Daniel\\AppData\\Roaming'
const isolated = base + '\\SCPT-V2-Preview'
describe('V2 preview profile isolation', () => {
  it('uses a dedicated default directory and non-RC6 identity', () => {
    expect(previewUserData(base, '', 'win32')).toBe(isolated)
    expect(PREVIEW_APP_ID).not.toBe('com.scpt.app')
  })
  it.each([base + '\\SCPT', base + '\\scpt\\projects', base, base + '\\SCPT V2 Preview', 'relative'])('never uses stable or ambiguous profile %s', value => {
    expect(previewUserData(base, value, 'win32')).toBe(isolated)
  })
  it('allows an explicit separate temporary test profile', () => {
    expect(previewUserData(base, 'C:\\Temp\\scpt-phase15-e2e', 'win32')).toBe('C:\\Temp\\scpt-phase15-e2e')
  })
})

describe('Continuité des mises à jour SCPT V2', () => {
  it('garde le même canal NSIS et protège le profil de données', () => {
    const { name, build } = JSON.parse(readFileSync('package.json', 'utf8'))
    expect(name).toBe('scpt-v2-preview')
    expect(build.appId).toBe(PREVIEW_APP_ID)
    expect(PREVIEW_APP_ID).toBe('com.scpt.v2.preview')
    expect(build.productName).toBe('SCPT V2 Preview')
    expect(build.nsis.perMachine).toBe(false)
    expect(build.nsis.deleteAppDataOnUninstall).toBe(false)
    expect(build.nsis.allowToChangeInstallationDirectory).toBe(false)
    expect(build.nsis.guid).toBeUndefined()
  })
})
