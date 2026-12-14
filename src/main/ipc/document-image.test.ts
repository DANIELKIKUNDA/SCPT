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

it('sépare une encre pâle du fond local sans modifier le fichier source', async () => {
  const { localContrast } = await import('./document-image')
  const pixels = Buffer.alloc(100 * 100, 225)
  for (let y = 20; y < 80; y++) for (let x = 48; x < 52; x++) pixels[y * 100 + x] = 185
  const input = await sharp(pixels, { raw: { width: 100, height: 100, channels: 1 } })
    .png()
    .toBuffer()
  const before = Buffer.from(input)
  const output = await sharp(await localContrast(input))
    .greyscale()
    .raw()
    .toBuffer()
  expect(output[5050]).toBe(0)
  expect(output[5020]).toBe(255)
  expect(input).toEqual(before)
})
