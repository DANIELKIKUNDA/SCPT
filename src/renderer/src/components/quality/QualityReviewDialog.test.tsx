import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ElectronAPI, ProjectDto, SceneDto } from '../../../../shared/types/electron-api'
import type { QualityRecord, QualityReview } from '../../../../shared/types/quality'
import { useEditorStore } from '../../stores/editor-store'
import { QualityReviewDialog } from './QualityReviewDialog'

const project = { id: 'p', titre: 'Cours', langueSource: 'fr' } as ProjectDto
const scene = { id: 's', type: 'texte', titre: 'Loi', texteAffiche: '18 ÷ 6 = 3', narrationTexte: 'Divisons.', dureeMs: 5000, mediaId: null,
  composition: { backgroundColor: '#0b1020', layout: 'centered' } } as unknown as SceneDto
let scenes: SceneDto[], stored: QualityRecord | null
const ok = <T,>(data: T) => ({ ok: true as const, data })
const save = vi.fn(async ({ review }: { review: QualityReview }) => ok(stored = { ...review, version: 1, appVersion: '2', validatedAt: '2026-12-22T10:00:00.000Z' }))

beforeEach(() => {
  scenes = [scene]; stored = null; save.mockClear()
  HTMLDialogElement.prototype.showModal = function () { this.open = true }
  HTMLDialogElement.prototype.close = function () { this.open = false }
  useEditorStore.getState().resetEditor()
  window.electronAPI = {
    scenesLoadSequence: async () => ok(scenes), mediaList: async () => ok([]),
    narrationGet: async () => ok({ priseFinaleId: 'v', statut: 'validee', prises: [{ id: 'v', dureeMs: 5000, checksum: 'c' }] }),
    subtitlesGet: async () => ok({ statut: 'brouillon', segments: [] }),
    qualityGet: async () => ok(stored), qualityValidate: save, qualityReport: async () => ok({ saved: true })
  } as unknown as ElectronAPI
})
const start = async (go = vi.fn()) => {
  render(<QualityReviewDialog project={project} go={go} />)
  fireEvent.click(screen.getByRole('button', { name: 'Contrôle qualité' }))
  await screen.findByRole('heading', { name: 'Votre relecture' })
  return go
}
const complete = () => {
  screen.getAllByRole('checkbox').forEach(box => fireEvent.click(box))
  fireEvent.change(screen.getByLabelText('Relecteur'), { target: { value: 'Daniel' } })
}

describe('Écran de contrôle qualité', () => {
  it('valide seulement après une relecture complète, puis demande une nouvelle relecture si le cours change', async () => {
    await start()
    const button = screen.getByRole<HTMLButtonElement>('button', { name: 'Valider le cours' })
    expect(button.disabled).toBe(true)
    complete()
    expect(button.disabled).toBe(false)
    fireEvent.click(button)
    await screen.findByRole('button', { name: 'Cours validé' })
    expect(save).toHaveBeenCalledOnce()
    scenes = [{ ...scene, texteAffiche: '18 ÷ 9 = 2' }]
    fireEvent.click(screen.getByRole('button', { name: 'Relancer' }))
    await screen.findByText('Le cours a changé depuis la dernière validation.')
    expect(screen.getAllByRole<HTMLInputElement>('checkbox').some(box => box.checked)).toBe(false)
  })
  it('ouvre la scène concernée et interdit la validation d’un défaut bloquant', async () => {
    scenes = [{ ...scene, texteAffiche: '' }]
    const go = await start()
    complete()
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Valider le cours' }).disabled).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Ouvrir : Scène vide, scène 1' }))
    expect(useEditorStore.getState().selectedSceneId).toBe('s')
    expect(go).toHaveBeenCalledWith('scenes')
  })
  it('refuse de valider un cours modifié pendant la relecture', async () => {
    await start()
    complete()
    scenes = [{ ...scene, narrationTexte: 'Autre texte.' }]
    fireEvent.click(screen.getByRole('button', { name: 'Valider le cours' }))
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('a changé pendant la relecture'))
    expect(save).not.toHaveBeenCalled()
  })
})
