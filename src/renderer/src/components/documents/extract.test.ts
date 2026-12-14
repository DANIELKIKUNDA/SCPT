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

describe('Éléments de cours', () => {
  it('préserve des groupes dans une fraction et la puissance', () => {
    const xml =
      '<p><oMath><f><num><r><t>x+1</t></r></num><den><sSup><e><r><t>y</t></r></e><sup><r><t>2</t></r></sup></sSup></den></f></oMath></p>'
    expect(office(word(xml), true)[0].text).toBe('((x+1) / ((y)^(2)))')
  })
  it('ne confond pas une disposition sans barre et une fraction', () => {
    const xml =
      '<p><oMath><f><fPr><type val="noBar"/></fPr><num><r><t>1</t></r></num><den><r><t>2</t></r></den></f></oMath></p>'
    expect(office(word(xml), true)[0].text).toBe('[Formule à vérifier]')
  })
  it('conserve les paragraphes dans la cellule et matérialise une cellule vide', () => {
    const xml =
      '<doc><tr><tc><p><t>Nom</t></p><p><t>Prénom</t></p></tc><tc><p/></tc><tc><p><t>Classe</t></p></tc></tr></doc>'
    expect(office(word(xml), true)[0].text).toBe('Nom / Prénom | — | Classe')
  })
  it('associe uniquement les images internes du bon bloc', () => {
    const img = new Uint8Array([1, 2, 3])
    const zip = zipSync({
      'word/document.xml': strToU8(
        '<doc xmlns:r="urn:rel"><p><drawing><blip r:embed="one"/></drawing></p><p><drawing><blip r:embed="two"/></drawing></p></doc>'
      ),
      'word/_rels/document.xml.rels': strToU8(
        '<Relationships><Relationship Id="one" Target="media/a.png"/><Relationship Id="two" TargetMode="External" Target="media/a.png"/></Relationships>'
      ),
      'word/media/a.png': img
    })
    const items = office(zip, true)
    expect(items[0].pictures).toEqual([img])
    expect(items[1].pictures).toBeUndefined()
  })
})

it('permet de récupérer le tableau entier et signale la fusion', () => {
  const rows = office(
    word(
      '<doc><tbl><tr><tc><gridSpan val="2"/><p><t>Cours</t></p></tc></tr><tr><tc><p><t>Nous</t></p></tc><tc><p><t>chantons</t></p></tc></tr></tbl></doc>'
    ),
    true
  )
  expect(rows[0].text).toBe('Cours [fusion]')
  expect(rows[1].table).toBe('Cours [fusion]\nNous | chantons')
})
describe('Équations Office', () => {
  const math = (value: string) => office(word('<p><oMath>' + value + '</oMath></p>'), true)[0].text
  const run = (value: string) => '<r><t>' + value + '</t></r>'
  it('distingue fonction, racine et indices', () => {
    expect(math('<func><fName>' + run('sin') + '</fName><e>' + run('x') + '</e></func>')).toBe(
      'sin(x)'
    )
    expect(math('<rad><deg>' + run('3') + '</deg><e>' + run('27') + '</e></rad>')).toBe(
      'racine(3 ; 27)'
    )
    expect(
      math(
        '<sSubSup><e>' +
          run('x') +
          '</e><sub>' +
          run('1') +
          '</sub><sup>' +
          run('2') +
          '</sup></sSubSup>'
      )
    ).toBe('(x)_(1)^(2)')
  })
  it('signale une matrice irrégulière et des délimiteurs ambigus', () => {
    const cell = '<e>' + run('1') + '</e>'
    expect(math('<m><mr>' + cell + '</mr><mr>' + cell + cell + '</mr></m>')).toContain('vérifier')
    expect(math('<d>' + cell + cell + '</d>')).toContain('vérifier')
    expect(math('<d>' + cell + '</d>')).toBe('(1)')
  })
})
