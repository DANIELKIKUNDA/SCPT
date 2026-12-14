import { describe, expect, it } from 'vitest'
import { activeCard, lessonCards } from './lesson-cards'

describe('tableau de résolution', () => {
  const sample = 'Quel trajet ?\n\nDonnées\nx₀ = 50 m\n\nRésultats\n300 m'
  it('laisse intactes les scènes ordinaires et une rubrique isolée', () => {
    expect(lessonCards('A\nB', 90, 30)).toEqual([])
    expect(lessonCards('Données\nx = 1', 90, 30)).toEqual([])
  })
  it('respecte les lignes Windows, les rubriques omises et toute la durée', () => {
    const cards = lessonCards(sample.replace(/\n/g, '\r\n'), 1800, 30)
    expect(cards.map(c => c.start)).toEqual([0, 600, 1200])
    expect(cards.map(c => c.body)).toEqual(['Quel trajet ?', 'x₀ = 50 m', '300 m'])
    expect(activeCard(cards, 1199)).toBe(1)
    expect(activeCard(cards, 1200)).toBe(2)
    expect(activeCard(cards, 1799)).toBe(2)
  })
  it('suit les repères manuels à la bonne image', () => {
    const cards = lessonCards(sample.replace('300 m', '[00:15] 350 m\n[00:20] 300 m'), 750, 25)
    expect(cards.map(c => c.start)).toEqual([0, 187, 375, 500])
    expect(cards[3].body).toBe('300 m')
    expect(activeCard(cards, 499)).toBe(2)
    expect(activeCard(cards, 500)).toBe(3)
  })
  it('refuse les temps inversés, hors scène et les doublons de rubrique', () => {
    expect(lessonCards(sample + '\n[00:04] a\n[00:03] b', 300, 30)).toEqual([])
    expect(lessonCards(sample + '\n[00:10] a', 300, 30)).toEqual([])
    expect(lessonCards(sample + '\nDonnées\nx', 300, 30)).toEqual([])
  })
})
