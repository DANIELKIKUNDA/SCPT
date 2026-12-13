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
