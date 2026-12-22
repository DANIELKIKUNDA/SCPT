import { expect, it, vi } from 'vitest'
import { createPicture, imagePrompt } from './cloudflare'
import { downloadCommons, readCommons, searchCommons } from './commons'

const image = (license: string, extra: object = {}, meta: object = {}) => ({ query: { pages: { 7: { pageid: 7, index: 1, title: 'File:Light_microscope.jpg', imageinfo: [{ thumburl: 'https://upload.wikimedia.org/a/330px-m.jpg', descriptionurl: 'https://commons.wikimedia.org/wiki/File:M.jpg', mime: 'image/jpeg', width: 2000, height: 1000, extmetadata: { LicenseShortName: { value: license }, Artist: { value: '<a href="x">Marie &amp; Paul</a>' }, ...meta }, ...extra }] } } } })
const signal = new AbortController().signal

it('garde seulement les licences qui permettent de publier', () => {
  for (const ok of ['CC0', 'Public domain', 'CC BY 4.0', 'CC BY-SA 3.0', 'CC BY-SA 3.0 de']) expect(readCommons(image(ok)), ok).toHaveLength(1)
  for (const no of ['CC BY-NC 4.0', 'CC BY-ND 2.0', 'GFDL', 'Fair use', '', 'All rights reserved']) expect(readCommons(image(no)), no).toHaveLength(0)
  expect(readCommons(image('CC0', {}, { Restrictions: { value: 'personality' } }))).toHaveLength(0)
})
it('nettoie le nom de l’auteur et refuse une autre adresse', () => {
  expect(readCommons(image('CC BY 4.0'))[0]).toMatchObject({ title: 'Light microscope', author: 'Marie & Paul', license: 'CC BY 4.0' })
  expect(readCommons(image('CC0', { thumburl: 'https://example.org/x.jpg' }))).toHaveLength(0)
  expect(readCommons({ batchcomplete: '' })).toEqual([])
  expect(() => readCommons({ query: { pages: 'x' } })).toThrow('illisible')
})
it('cherche des images puis télécharge la version large', async () => {
  const get = vi.fn(async (url: string) => url.includes('api.php') ? new Response(JSON.stringify(image('CC0'))) : new Response(new Uint8Array([1, 2, 3])))
  expect(await searchCommons('mitose "x"', get as never, signal)).toHaveLength(1)
  expect(new URL(get.mock.calls[0][0]).searchParams.get('gsrsearch')).toMatch(/^mitose\s+x\s+filetype:bitmap\|drawing$/u)
  expect(await downloadCommons(7, get as never, signal)).toHaveLength(3)
  expect(new URL(get.mock.calls[1][0]).searchParams.get('iiurlwidth')).toBe('1920')
  await expect(downloadCommons(7, (async () => new Response(JSON.stringify(image('GFDL')))) as never, signal)).rejects.toThrow('licence libre')
})
it('explique les refus en français', async () => {
  await expect(searchCommons('mitose', (async () => { throw Error('ENOTFOUND') }) as never, signal)).rejects.toThrow('Vérifiez Internet')
  await expect(searchCommons('mitose', (async () => new Response('', { status: 429 })) as never, signal)).rejects.toThrow('Attendez')
})
it('demande une image à Cloudflare sans exposer le jeton', async () => {
  const account = 'a'.repeat(32), token = 'jeton_de_test_0123456789'
  const get = vi.fn(async () => new Response(JSON.stringify({ result: { image: Buffer.alloc(120, 7).toString('base64') }, success: true })))
  expect(await createPicture(account, token, 'un transformateur', 'photo', get as never, signal)).toHaveLength(120)
  const [url, init] = get.mock.calls[0] as unknown as [string, RequestInit]
  expect(url).toContain('/accounts/' + account + '/ai/run/@cf/black-forest-labs/flux-1-schnell')
  expect(url).not.toContain(token)
  expect(JSON.parse(String(init.body))).toMatchObject({ prompt: imagePrompt('un transformateur', 'photo') })
  const say = (status: number, body: string) => createPicture(account, token, 'un transformateur', 'photo', (async () => new Response(body, { status })) as never, signal)
  await expect(say(429, '{"errors":[{"code":4006,"message":"you have used up your daily free allocation of 10,000 neurons"}]}')).rejects.toThrow('Quota gratuit')
  await expect(say(401, '{}')).rejects.toThrow('jeton Cloudflare refusé')
  await expect(say(200, '{"result":{}}')).rejects.toThrow('n’a pas renvoyé')
  await expect(createPicture('x', token, 'essai', 'photo', get as never, signal)).rejects.toThrow('Configurez')
})
