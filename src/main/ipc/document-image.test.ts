// @vitest-environment node
import { expect, it } from 'vitest'
import sharp from 'sharp'
import { normalizePicture, sourceName, imageRequest } from './document-image'

it('refuse les données actives ou déguisées en image', async () => {
  await expect(normalizePicture(Buffer.from('<svg onload="alert(1)"/>'))).rejects.toThrow()
  await expect(normalizePicture(Buffer.from([255, 216, 255, 0]))).rejects.toThrow()
})
it('ne prend ni chemin ni paramètres de commande du document', () => {
  expect(sourceName('../A:B\\d.png')).not.toMatch(/[\\/:]/)
  expect(
    imageRequest.safeParse({
      projetId: '01ARZ3NDEKTSV4RRFFQ69G5FAV',
      action: 'ocr',
      source: 'page',
      image: new Uint8Array(30),
      path: 'input'
    }).success
  ).toBe(false)
})
it('convertit le JPEG en PNG avec une taille plafonnée', async () => {
  const jpeg = await sharp({
    create: { width: 3000, height: 150, channels: 3, background: 'white' }
  })
    .jpeg()
    .toBuffer()
  const meta = await sharp(await normalizePicture(jpeg)).metadata()
  expect([meta.format, meta.width, meta.height]).toEqual(['png', 2400, 120])
})
