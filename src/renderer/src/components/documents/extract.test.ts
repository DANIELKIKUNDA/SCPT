import { describe, expect, it } from 'vitest'
import { strToU8, zipSync } from 'fflate'
import { extract, maxFile, office } from './extract'

const word = (body: string) => zipSync({ 'word/document.xml': strToU8(body) })
const signal = new AbortController().signal
describe('Import de cours hors ligne', () => {
  it('préserve accents, provenance et tableaux, sans charger les images', () => {
    const xml =
      '<doc><p><t>Élève</t><drawing/></p><tr><tc><p><t>Je</t></p></tc><tc><p><t>lis</t></p></tc></tr></doc>'
    expect(office(word(xml), true)).toEqual([
      { origin: 'Bloc Word 1', text: 'Élève [Illustration]' },
      { origin: 'Bloc Word 2', text: 'Je | lis' }
    ])
  })
  it('signale une formule structurée au lieu de perdre la fraction', () => {
    expect(
      office(word('<doc><p><oMath><t>30</t><t>3</t></oMath></p></doc>'), true)[0].text
    ).toContain('Formule à vérifier')
  })
  it('respecte l’ordre de présentation réorganisé', () => {
    const archive = zipSync({
      'ppt/presentation.xml': strToU8(
        '<p xmlns:r="urn:rel"><sldId r:id="a"/><sldId r:id="b"/></p>'
      ),
      'ppt/_rels/presentation.xml.rels': strToU8(
        '<r><Relationship Id="a" Target="slides/slide2.xml"/><Relationship Id="b" Target="slides/slide1.xml"/></r>'
      ),
      'ppt/slides/slide1.xml': strToU8('<p><t>Réponse</t></p>'),
      'ppt/slides/slide2.xml': strToU8('<p><t>Question</t></p>')
    })
    expect(office(archive, false).map((p) => p.text)).toEqual(['Question', 'Réponse'])
  })
  it('refuse les entités et fichiers mal formés', () => {
    for (const xml of ['<!DOCTYPE doc><doc/>', '<doc><p>', '<doc/>']) {
      expect(() => office(word(xml), true)).toThrow()
    }
  })
  it('refuse un volume excessif avant lecture', async () => {
    await expect(extract({ size: maxFile + 1, name: 'x.pdf' } as File, signal)).rejects.toThrow(
      /volumineux/
    )
  })
  it('refuse un format à macros', async () => {
    await expect(extract(new File([], 'x.docm'), signal)).rejects.toThrow(/DOCX/)
  })
  it('limite aussi le texte après décompression', () => {
    expect(() => office(word('<p><t>' + 'a'.repeat(400001) + '</t></p>'), true)).toThrow(
      /volumineux/
    )
  })
})
