import { MathText } from '../components/MathText'
import { hasMath, markMath } from '../utils/math-text'
import { lineProgress, type Reveal } from './line-progress'
import type { PreviewDeclination, PreviewScene } from '../types/preview-types'
import type { PreviewTheme } from '../themes/themes'
import { SceneShell } from '../components/SceneShell'
import { bodySize } from '../utils/fit-text'
import { metricsForDeclination } from '../utils/declination-layout'

export function TextScene({ scene, theme, declination, reveal }: { reveal?: Reveal; scene: PreviewScene; theme: PreviewTheme; declination: PreviewDeclination }): JSX.Element {
  const metrics = metricsForDeclination(declination)
  return (
    <SceneShell scene={scene} theme={theme} declination={declination}>
      {scene.titre && (
        <h1 style={{ fontSize: metrics.titleFontSize, lineHeight: 1.08, margin: 0, maxWidth: metrics.contentMaxWidth, letterSpacing: -1 }}>
          {scene.titre}
        </h1>
      )}
      {scene.texteAffiche && (
        <p
          style={{
            fontSize: bodySize(scene.texteAffiche, metrics, declination, scene.composition.layout.startsWith('split-')) * (hasMath(markMath(scene.texteAffiche)) ? 0.88 : 1),
            lineHeight: 1.38,
            margin: 0,
            maxWidth: metrics.contentMaxWidth,
            color: theme.mutedText,
            whiteSpace: 'pre-wrap'
          }}
        >
          {reveal ? scene.texteAffiche.split(/\r?\n/u).map((line, index, lines) => {
            const progress = lineProgress(reveal, index, lines.length, scene.transition.durationMs)
            return <span key={index} style={{
              display: 'block', opacity: progress, transform: 'translateY(' + (1 - progress) * 18 + 'px)'
            }}>{line ? <MathText text={line} /> : '\u00a0'}</span>
          }) : <MathText text={scene.texteAffiche} />}
        </p>
      )}
      {!scene.titre && !scene.texteAffiche && (
        <p style={{ fontSize: metrics.bodyFontSize, color: theme.mutedText }}>Scène texte vide</p>
      )}
    </SceneShell>
  )
}
