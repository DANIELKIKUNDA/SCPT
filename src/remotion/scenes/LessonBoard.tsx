import type { PreviewScene, PreviewDeclination } from '../types/preview-types'
import type { PreviewTheme } from '../themes/themes'
import { metricsForDeclination } from '../utils/declination-layout'
import { activeCard, type Card } from './lesson-cards'

interface Props {
  cards: Card[]
  frame: number
  scene: PreviewScene
  theme: PreviewTheme
  declination: PreviewDeclination
  reduceMotion: boolean
}

export function LessonBoard({ cards, frame, scene, theme, declination, reduceMotion }: Props) {
  const { width, height } = declination.resolution
  const { safeZone: safe } = metricsForDeclination(declination)
  const w = width - safe.left - safe.right
  const h = height - safe.top - safe.bottom
  const u = Math.min(w / 940, h / 900)
  const dark = theme.text === '#f5f7fb'
  const gold = dark ? '#ffcf58' : '#844300'
  const mint = dark ? '#5ce3ce' : '#006758'
  const index = activeCard(cards, frame)
  const current = cards[index]
  const stages = cards.filter((card, i) => card.stage >= 0 && cards[i - 1]?.stage !== card.stage)
  const fade = reduceMotion ? 1 : Math.min(1, (frame - current.start + 1) / 7)
  const lines = current.body.split('\n')
  const longest = Math.max(1, ...lines.map(line => line.length))
  const font = Math.min(76 * u, w * 1.27 / longest, h * 0.36 / lines.length)
  const title = scene.titre || 'Résolution guidée'
  return (
    <div style={{
      position: 'absolute', inset: 0, background: scene.composition.backgroundColor || theme.background,
      color: theme.text, fontFamily: 'Segoe UI, Arial, sans-serif', fontVariantNumeric: 'tabular-nums',
      padding: `${safe.top}px ${safe.right}px ${safe.bottom}px ${safe.left}px`,
      display: 'flex', flexDirection: 'column', alignItems: 'stretch'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', height: h * 0.11 }}>
        <strong style={{ fontSize: Math.min(38 * u, w / Math.max(1, title.length)), maxWidth: '80%' }}>{title}</strong>
        <span style={{ fontSize: 24 * u, color: mint, fontWeight: 700 }}>{index + 1} / {cards.length}</span>
      </div>
      <div style={{ display: 'flex', gap: 10 * u }}>
        {stages.map(card => (
          <div key={card.stage} style={{
            flex: 1, paddingTop: 14 * u, textAlign: 'center', fontSize: 24 * u, fontWeight: 700,
            borderTop: `${6 * u}px solid ${card.stage === current.stage ? gold : card.stage < current.stage ? mint : theme.mutedText}`,
            color: card.stage === current.stage ? gold : theme.mutedText
          }}>{card.title}</div>
        ))}
      </div>
      <div style={{ height: h * 0.60, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 32 * u }}>
        <div style={{ color: mint, fontWeight: 700, fontSize: 31 * u, letterSpacing: 2 * u }}>
          {current.title.toUpperCase()}
        </div>
        <div style={{
          fontWeight: 650, fontSize: font, textAlign: 'center', whiteSpace: 'pre-wrap', lineHeight: 1.32,
          color: current.stage === 4 ? gold : theme.text, opacity: 0.5 + fade / 2,
          transform: 'translateY(' + (1 - fade) * 12 * u + 'px)', overflowWrap: 'anywhere', maxWidth: w
        }}>{current.body}</div>
      </div>
    </div>
  )
}
