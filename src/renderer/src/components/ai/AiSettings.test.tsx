import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, cleanup } from '@testing-library/react'
import type { AiConnection } from '../../../../shared/types/ai'
import type { ElectronAPI } from '../../../../shared/types/electron-api'
import { AiSettings } from './AiSettings'

const status = { keyConfigured: false, keyPersisted: false, secureStorage: false, totalRamMiB: 8192, availableRamMiB: 4096, logicalCpus: 4, busy: false, requestsRemaining: 10 }
let prior: PropertyDescriptor | undefined
let priorModal: PropertyDescriptor | undefined
beforeEach(() => {
  prior = Object.getOwnPropertyDescriptor(window, 'electronAPI')
  // jsdom is not a native Electron window: emulate the modal API only.
  priorModal = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'showModal')
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value: function (this: HTMLDialogElement) { this.open = true } })
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  if (priorModal) Object.defineProperty(HTMLDialogElement.prototype, 'showModal', priorModal)
  else Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal')
  if (prior) Object.defineProperty(window, 'electronAPI', prior)
  else Reflect.deleteProperty(window, 'electronAPI')
})
describe('Phase 15 — configuration utilisateur', () => {
  it('affiche le manuel et ne déclenche pas de test IA automatiquement', async () => {
    const aiStatus = vi.fn(async () => ({ ok: true as const, data: status }))
    const aiTest = vi.fn(async (input: AiConnection) => ({ ok: true as const, data: { provider: input.provider, model: input.model, answer: 'Bonjour' } }))
    Object.defineProperty(window, 'electronAPI', { configurable: true, value: { aiStatus, aiTest } as Partial<ElectronAPI> })
    render(<AiSettings />)
    expect(screen.getByText('Le studio manuel reste utilisable sans IA.')).toBeDefined()
    expect(aiTest).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Configurer et tester un moteur IA' }))
    await waitFor(() => expect(aiStatus).toHaveBeenCalledTimes(1))
    expect(aiTest).not.toHaveBeenCalled()
    fireEvent.change(screen.getByLabelText('Moteur'), { target: { value: 'local' } })
    fireEvent.change(screen.getByLabelText('Identifiant du modèle (tel que fourni par votre moteur)'), { target: { value: 'test' } })
    fireEvent.click(screen.getByRole('button', { name: 'Tester avec consentement' }))
    await waitFor(() => expect(screen.getByText('Bonjour')).toBeDefined())
    expect(aiTest).toHaveBeenCalledTimes(1)
    expect(aiTest.mock.calls[0]).toEqual([{ provider: 'local', model: 'test', profile: 'eco', prompt: 'Explique le mouvement rectiligne uniforme en deux phrases.' }])
  })
  it('détecte les alias uniquement sur clic et ne lance pas d’inférence', async () => {
    const aiStatus = vi.fn(async () => ({ ok: true as const, data: { ...status, outputTokensRemaining: 1024 } }))
    const aiLocalModels = vi.fn(async () => ({ ok: true as const, data: { models: ['local-stub'] } }))
    const aiTest = vi.fn()
    Object.defineProperty(window, 'electronAPI', { configurable: true, value: { aiStatus, aiLocalModels, aiTest } })
    render(<AiSettings />)
    fireEvent.click(screen.getByRole('button', { name: 'Configurer et tester un moteur IA' }))
    await waitFor(() => expect(aiStatus).toHaveBeenCalled())
    fireEvent.change(screen.getByLabelText('Moteur'), { target: { value: 'local' } })
    expect(aiLocalModels).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Détecter les modèles locaux' }))
    await waitFor(() => expect(screen.getByLabelText('Modèles détectés')).toBeDefined())
    fireEvent.change(screen.getByLabelText('Modèles détectés'), { target: { value: 'local-stub' } })
    expect((screen.getByLabelText('Identifiant du modèle (tel que fourni par votre moteur)') as HTMLInputElement).value).toBe('local-stub')
    expect(aiTest).not.toHaveBeenCalled()
  })

  it('maintient les clés indépendantes et refuse un modèle OpenRouter non free dans l’interface', async () => {
    const aiStatus = vi.fn(async () => ({ ok: true as const, data: { ...status, providerKeys: { gemini: { configured: true, persisted: false }, groq: { configured: true, persisted: false }, openrouter: { configured: true, persisted: false } } } }))
    const aiTest = vi.fn()
    Object.defineProperty(window, 'electronAPI', { configurable: true, value: { aiStatus, aiTest } })
    render(<AiSettings />)
    fireEvent.click(screen.getByRole('button', { name: 'Configurer et tester un moteur IA' }))
    await waitFor(() => expect(aiStatus).toHaveBeenCalled())
    fireEvent.change(screen.getByLabelText('Moteur'), { target: { value: 'groq' } })
    fireEvent.change(screen.getByLabelText(/Clé API Groq/), { target: { value: 'test-secret-entry' } })
    fireEvent.change(screen.getByLabelText('Moteur'), { target: { value: 'openrouter' } })
    expect((screen.getByLabelText(/Clé API OpenRouter/) as HTMLInputElement).value).toBe('')
    fireEvent.change(screen.getByLabelText('Identifiant du modèle (tel que fourni par votre moteur)'), { target: { value: 'organisation/model' } })
    expect((screen.getByRole('button', { name: 'Tester avec consentement' }) as HTMLButtonElement).disabled).toBe(true)
    fireEvent.change(screen.getByLabelText('Identifiant du modèle (tel que fourni par votre moteur)'), { target: { value: 'organisation/model:free' } })
    expect((screen.getByRole('button', { name: 'Tester avec consentement' }) as HTMLButtonElement).disabled).toBe(false)
    expect(aiTest).not.toHaveBeenCalled()
  })

  it('préremplit seulement le modèle pilote et ne déclenche aucun téléchargement', async () => {
    const aiStatus = vi.fn(async () => ({ ok: true as const, data: status }))
    const aiOllamaInstall = vi.fn()
    Object.defineProperty(window, 'electronAPI', { configurable: true, value: { aiStatus, aiOllamaInstall } })
    render(<AiSettings />)
    fireEvent.click(screen.getByRole('button', { name: 'Configurer et tester un moteur IA' }))
    await waitFor(() => expect(aiStatus).toHaveBeenCalled())
    fireEvent.change(screen.getByLabelText('Moteur'), { target: { value: 'ollama' } })
    fireEvent.click(screen.getByText('Installer un modèle avec empreinte connue (avancé)'))
    fireEvent.click(screen.getByRole('button', { name: /Préremplir Qwen2.5/ }))
    expect((screen.getByLabelText('Identifiant du modèle (tel que fourni par votre moteur)') as HTMLInputElement).value).toBe('qwen2.5:0.5b')
    expect((screen.getByLabelText('SHA-256 attendu du manifeste') as HTMLInputElement).value).toBe('a8b0c51577010a279d933d14c2a8ab4b268079d44c5c8830c0a93900f1827c67')
    expect(aiOllamaInstall).not.toHaveBeenCalled()
  })

})
