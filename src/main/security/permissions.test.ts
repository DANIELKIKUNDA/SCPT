import { expect, it, vi } from 'vitest'
vi.mock('electron', () => ({ session: {} }))
import { permitted } from './permissions'
it('n’ouvre que le micro, et seulement pendant un enregistrement', () => {
  expect(permitted('media', { mediaTypes: ['audio'] }, true)).toBe(true)
  expect(permitted('media', { mediaTypes: ['audio'] }, false)).toBe(false)
  expect(permitted('media', { mediaTypes: ['audio', 'video'] }, true)).toBe(false)
  expect(permitted('media', {}, true)).toBe(false)
  for (const other of ['geolocation', 'notifications', 'openExternal', 'clipboard-read', 'display-capture']) expect(permitted(other, {}, true)).toBe(false)
})
