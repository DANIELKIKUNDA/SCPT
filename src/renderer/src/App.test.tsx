import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import App from './App'

describe('App — accueil guidé', () => {
  it('affiche l’identité SCPT', () => {
    render(<App />)
    expect(screen.getByText('SCPT')).toBeDefined()
    expect(screen.getByText('Studio de Création Pédagogique et Technique')).toBeDefined()
  })

  it('explore le catalogue et change de sujet sans création', () => {
    render(<App />)
    expect(screen.getByText(/Quel cours préparez-vous/)).toBeDefined()
    const menu=screen.getByLabelText(/Ou partez d’un atelier/)
    fireEvent.change(menu,{target:{value:'3'}})
    expect(screen.getByRole('img',{name:'Cycle à quatre temps'})).toBeDefined()
    expect(localStorage.getItem('scpt:topic')).toBe('3')
    localStorage.removeItem('scpt:topic')
  })

  it('expose les actions principales', () => {
    render(<App />)
    expect(screen.getAllByText('Nouveau projet').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByRole('button',{name:'Mes projets'})).toBeDefined()
    expect(screen.getByRole('button',{name:'Utiliser ce modèle'})).toBeDefined()
  })

  it('ouvre directement Mes projets sans le panneau de bienvenue', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Mes projets' }))
    expect(screen.getByRole('heading', { name: 'Mes projets' })).toBeDefined()
    expect(screen.queryByText(/Quel cours préparez-vous/)).toBeNull()
    expect(screen.getByRole('searchbox')).toBeDefined()
  })

  it('affiche les préférences de confort', () => {
    render(<App />)
    expect(screen.queryByText('Apparence')).toBeNull()
    fireEvent.click(screen.getByRole('button',{name:'Préférences'}))
    expect(screen.getByText('Apparence')).toBeDefined()
    expect(screen.getByText('Réduire les animations')).toBeDefined()
  })
})
