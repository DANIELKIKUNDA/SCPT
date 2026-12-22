import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import { humanChecks, qualityLevels, qualityTargets, qualityThemes, type QualityLevel, type QualityRecord, type QualityReview } from '../../shared/types/quality'

const checkIds = humanChecks.map(([id]) => id) as [typeof humanChecks[number][0], ...(typeof humanChecks[number][0])[]]
export const qualityReviewSchema = z.object({
  fingerprint: z.string().regex(/^[a-f0-9]{16}$/),
  scenes: z.number().int().min(0).max(5000),
  durationMs: z.number().int().nonnegative(),
  findings: z.array(z.object({
    code: z.string().regex(/^[a-z-]{1,40}$/),
    level: z.enum(qualityLevels),
    theme: z.enum(qualityThemes),
    target: z.enum(qualityTargets),
    scene: z.number().int().positive().optional(),
    sceneId: z.string().max(100).optional(),
    title: z.string().min(1).max(160),
    detail: z.string().max(2000)
  })).max(10000),
  confirmed: z.array(z.enum(checkIds)).max(humanChecks.length),
  reviewer: z.string().trim().max(80),
  notes: z.string().trim().max(2000)
})
const recordSchema = qualityReviewSchema.extend({ version: z.literal(1), appVersion: z.string(), validatedAt: z.string() })

/** Raison pour laquelle la validation est refusée, ou null si elle est possible. */
export function refusal(review: QualityReview): string | null {
  if (!review.scenes) return 'Le montage est vide.'
  if (review.findings.some(item => item.level === 'bloquant')) return 'Corrigez d’abord les défauts bloquants.'
  if (humanChecks.some(([id]) => !review.confirmed.includes(id))) return 'Confirmez chaque point de la relecture.'
  if (!review.reviewer) return 'Indiquez le nom du relecteur.'
  return null
}

export class QualityStore {
  constructor(private readonly projectDir: string) {}
  private get file(): string { return join(this.projectDir, 'quality', 'validation.json') }

  async read(): Promise<QualityRecord | null> {
    try {
      const parsed = recordSchema.safeParse(JSON.parse(await readFile(this.file, 'utf8')))
      // Un fichier abîmé ne vaut pas validation. Le projet reste utilisable.
      return parsed.success ? parsed.data : null
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT' || error instanceof SyntaxError) return null
      throw error
    }
  }

  async validate(review: QualityReview, appVersion: string, now = new Date()): Promise<QualityRecord> {
    const reason = refusal(review)
    if (reason) throw new Error(reason)
    const record: QualityRecord = { ...review, version: 1, appVersion, validatedAt: now.toISOString() }
    await mkdir(join(this.projectDir, 'quality'), { recursive: true })
    const temporary = `${this.file}.${randomUUID()}.tmp`
    try {
      await writeFile(temporary, JSON.stringify(record, null, 2), { encoding: 'utf8', flag: 'wx' })
      await rename(temporary, this.file)
    } catch (error) {
      await rm(temporary, { force: true })
      throw error
    }
    return record
  }
}

const escape = (value: string): string => value.replace(/[&<>"']/gu, c => `&#${c.charCodeAt(0)};`)
const labels: Record<QualityLevel, string> = { bloquant: 'Bloquant', verifier: 'À vérifier', conseil: 'Conseil' }

export function qualityHtml(input: { title: string; review: QualityReview; record: QualityRecord | null; appVersion: string; createdAt: Date }): string {
  const { title, review, record, appVersion, createdAt } = input
  const valid = record?.fingerprint === review.fingerprint ? record : null
  const date = (value: Date | string): string => new Date(value).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })
  const seconds = Math.round(review.durationMs / 1000)
  const confirmed = valid?.confirmed ?? review.confirmed
  const status = valid ? `Validé par ${escape(valid.reviewer)} le ${date(valid.validatedAt)}`
    : record ? 'Contenu modifié depuis la dernière validation' : 'Non validé'
  const rows = review.findings.map(item => `<tr><td>${labels[item.level]}</td><td>${item.scene ?? '—'}</td><td>${item.theme}</td><td><b>${escape(item.title)}</b><br>${escape(item.detail)}</td></tr>`).join('')
  const notes = valid?.notes ?? review.notes
  return `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<title>Contrôle qualité · ${escape(title)}</title>
<style>body{font:16px/1.5 "Segoe UI",Arial,sans-serif;color:#14202e;max-width:900px;margin:32px auto;padding:0 20px;overflow-wrap:anywhere}
h1{font-size:28px;margin:0 0 4px}h2{font-size:20px;margin:28px 0 8px}p{margin:6px 0}
.status{border:1px solid #8fa3b5;padding:12px 16px;margin:18px 0;font-weight:600}
table{border-collapse:collapse;width:100%}th,td{border:1px solid #b9c6d2;padding:8px;text-align:left;vertical-align:top}th{background:#edf2f6}tr{break-inside:avoid}
ul{list-style:none;padding:0}li{margin:6px 0}.note{white-space:pre-wrap}small{color:#4a5d70}@media print{body{margin:0}}</style></head>
<body><h1>${escape(title)}</h1><p>Contrôle qualité du ${date(createdAt)}</p>
<p>${review.scenes} scène${review.scenes > 1 ? 's' : ''} · ${Math.floor(seconds / 60)} min ${seconds % 60} s</p>
<p class="status">${status}</p>
<h2>Contrôles automatiques</h2>${rows ? `<table><thead><tr><th>Niveau</th><th>Scène</th><th>Thème</th><th>Constat</th></tr></thead><tbody>${rows}</tbody></table>` : '<p>Aucun défaut détecté par ces contrôles.</p>'}
<h2>Relecture de l’enseignant</h2><ul>${humanChecks.map(([id, text]) => `<li>${confirmed.includes(id) ? '☑' : '☐'} ${escape(text)}</li>`).join('')}</ul>
${notes ? `<h2>Remarques</h2><p class="note">${escape(notes)}</p>` : ''}
<p><small>Les contrôles automatiques ne garantissent pas l’exactitude du cours. Ils ne remplacent pas la relecture.</small></p>
<p><small>SCPT ${escape(appVersion)} · empreinte du contenu ${escape(review.fingerprint)}</small></p></body></html>`
}
