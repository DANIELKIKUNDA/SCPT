import { existsSync, readFileSync } from 'node:fs'
import { mkdir, rename, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { app, type IpcMain } from 'electron'
import { z } from 'zod'
import { IPC_CHANNELS } from '../../shared/ipc/channels'
import { ipcFailure, ipcSuccess } from '../../shared/types/ipc'
import { allowMicrophone } from '../security/permissions'

/** L’enregistrement reste dans le dossier privé de l’application. Il n’entre ni dans un projet ni dans une sauvegarde de cours. */
export const personalVoicePath = (): string => join(app.getPath('userData'), 'voices', 'ma-voix.wav')

/** Durée d’un WAV mono 24 kHz 16 bits produit par la fenêtre, ou zéro s’il a une autre forme. */
export function wavSeconds(bytes: Uint8Array): number {
  const b = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  if (b.length < 1000 || b.toString('latin1', 0, 4) !== 'RIFF' || b.toString('latin1', 8, 16) !== 'WAVEfmt ' || b.toString('latin1', 36, 40) !== 'data') return 0
  if (b.readUInt16LE(20) !== 1 || b.readUInt16LE(22) !== 1 || b.readUInt32LE(24) !== 24000 || b.readUInt16LE(34) !== 16 || b.readUInt32LE(40) !== b.length - 44) return 0
  return (b.length - 44) / 48000
}
export function registerPersonalVoiceHandlers(handle: IpcMain['handle']): void {
  const status = () => {
    try { const seconds = existsSync(personalVoicePath()) ? wavSeconds(readFileSync(personalVoicePath())) : 0; return { recorded: seconds > 0, seconds } } catch { return { recorded: false, seconds: 0 } }
  }
  handle(IPC_CHANNELS.VOICE_STATUS, () => ipcSuccess(status()))
  handle(IPC_CHANNELS.VOICE_MICROPHONE, (_event, raw: unknown) => { allowMicrophone(raw === true); return ipcSuccess(raw === true) })
  handle(IPC_CHANNELS.VOICE_SAVE, async (_event, raw: unknown) => {
    allowMicrophone(false)
    const input = z.object({ wav: z.instanceof(Uint8Array).refine(b => b.length <= 3_000_000), own: z.literal(true) }).strict().safeParse(raw)
    const seconds = input.success ? wavSeconds(input.data.wav) : 0
    if (!input.success || seconds < 8 || seconds > 60) return ipcFailure('VALIDATION_ERROR', 'Enregistrez votre voix pendant 8 à 60 secondes et confirmez qu’il s’agit de la vôtre.')
    const path = personalVoicePath()
    try {
      await mkdir(dirname(path), { recursive: true })
      await writeFile(path + '.tmp', input.data.wav, { mode: 0o600 })
      await rename(path + '.tmp', path)
      return ipcSuccess(status())
    } catch { return ipcFailure('IPC_ERROR', 'Enregistrement impossible. Vérifiez l’espace libre.') }
  })
  handle(IPC_CHANNELS.VOICE_DELETE, async () => {
    allowMicrophone(false)
    try { await rm(personalVoicePath(), { force: true }); return ipcSuccess(status()) } catch { return ipcFailure('IPC_ERROR', 'Suppression impossible.') }
  })
}
