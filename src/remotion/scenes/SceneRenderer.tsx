import {readChapter} from './chapter'
import {ChapterSlide} from './ChapterSlide'
import {decode} from './atelier'
import {AtelierSlide} from './AtelierSlide'
import {decodeVisuel} from './visuel'
import {VisuelSlide} from './VisuelSlide'
import { LessonSlide } from './LessonSlide'
import { readLesson } from './lesson'
import { readMotion } from './mru'
import { MruBoard } from './MruBoard'
import { lessonCards } from './lesson-cards'
import { LessonBoard } from './LessonBoard'
import { useCurrentFrame, useVideoConfig } from 'remotion'
import type { PreviewDeclination, PreviewScene } from '../types/preview-types'
import { resolveThemeForBackground, type PreviewTheme } from '../themes/themes'
import { transitionStyle } from '../animations/transitions'
import { TextScene } from './TextScene'
import { FormulaScene } from './FormulaScene'
import { ImageScene } from './ImageScene'
import { CodeScene } from './CodeScene'
import { DiagramScene } from './DiagramScene'

interface SceneRendererProps {
  scene: PreviewScene
  theme: PreviewTheme
  durationInFrames: number
  reduceMotion: boolean
  declination: PreviewDeclination
}

export function SceneRenderer({ scene, theme, durationInFrames, reduceMotion, declination }: SceneRendererProps): JSX.Element {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const style = transitionStyle({ frame, durationInFrames, fps, transition: scene.transition, reduceMotion })
  const readableTheme = resolveThemeForBackground(theme, scene.composition.backgroundColor)

  let content: JSX.Element
  switch (scene.type) {
    case 'texte': {
      const chapter=readChapter(scene.texteAffiche)
      if(chapter){
        const safe=declination.safeZone
        content=<div style={{position:'absolute',inset:0,background:'#081b2e'}}>
          <div style={{position:'absolute',top:safe?.top??'4%',left:safe?.left??'4%',right:safe?.right??'4%',bottom:'16%'}}>
            <ChapterSlide chapter={chapter} title={scene.titre||chapter.role} progress={frame/Math.max(1,durationInFrames-1)} portrait={declination.format!=='HORIZONTAL_16_9'} reduced={reduceMotion}/>
          </div>
        </div>
        break
      }
      const visuel=decodeVisuel(scene.texteAffiche)
      if(visuel){
        const safe=declination.safeZone
        content=<div style={{position:'absolute',inset:0,background:'#071827'}}>
          <div style={{position:'absolute',top:safe?.top??'4%',left:safe?.left??'4%',right:safe?.right??'4%',bottom:'13%'}}>
            <VisuelSlide visuel={visuel} p={durationInFrames<=1?1:frame/(durationInFrames-1)} reduced={reduceMotion} portrait={declination.format!=='HORIZONTAL_16_9'}/>
          </div>
        </div>
        break
      }
      const lab=decode(scene.texteAffiche)
      if(lab){
        const safe=declination.safeZone
        content=<div style={{position:'absolute',inset:0,background:'#081828'}}>
          <div style={{position:'absolute',top:safe?.top??'4%',left:safe?.left??'4%',right:safe?.right??'4%',bottom:'16%'}}>
            <AtelierSlide lab={{...lab,seconds:scene.dureeMs/1000}} p={durationInFrames<=1?1:frame/(durationInFrames-1)}
              reduced={reduceMotion} portrait={declination.format!=='HORIZONTAL_16_9'}/>
          </div>
        </div>
        break
      }
      const lesson = readLesson(scene.texteAffiche)
      if (lesson) {
        const safe = declination.safeZone
        content = <div style={{position:'absolute',inset:0,background:'#091b30'}}>
          <div style={{position:'absolute',top:safe?.top ?? '5%',left:safe?.left ?? '4%',
            right:safe?.right ?? '4%',bottom:'20%'}}>
            <LessonSlide lesson={lesson} elapsed={reduceMotion && ['Solide 3D','Graphique','Optique'].includes(lesson.format)
              ? Math.floor(4 * frame / Math.max(1,durationInFrames-1)) * lesson.seconds / 4 : (frame / Math.max(1,durationInFrames-1))*lesson.seconds}
              portrait={declination.format !== 'HORIZONTAL_16_9'}/>
          </div>
        </div>
        break
      }
      const model = readMotion(scene.texteAffiche)
      if (model) {
        const fraction = durationInFrames <= 1 ? 1 : frame / (durationInFrames - 1)
        const safe = declination.safeZone
        content = <div style={{ position: 'absolute', inset: 0, background: '#091b30' }}>
          <div style={{ position: 'absolute', top: safe?.top ?? '6%', left: safe?.left ?? '5%',
            right: safe?.right ?? '5%', bottom: '21%' }}>
            <MruBoard model={model} fraction={reduceMotion ? Math.floor(fraction * 4) / 4 : fraction}
              portrait={declination.format !== 'HORIZONTAL_16_9'} title={scene.titre} />
          </div>
        </div>
        break
      }
      const cards = scene.transition.type === 'progressive' && scene.transition.durationMs > 0
        ? lessonCards(scene.texteAffiche ?? '', durationInFrames, fps) : []
      content = cards.length > 0 ? (
        <LessonBoard cards={cards} frame={frame} scene={scene} theme={readableTheme}
          declination={declination} reduceMotion={reduceMotion} />
      ) : <TextScene reveal={scene.transition.type === 'progressive' && !reduceMotion && scene.transition.durationMs > 0
        ? { frame, fps, durationInFrames } : undefined} scene={scene} theme={readableTheme} declination={declination} />
      break
    }
    case 'formule':
      content = <FormulaScene scene={scene} theme={readableTheme} declination={declination} />
      break
    case 'image':
      content = <ImageScene scene={scene} theme={readableTheme} declination={declination} />
      break
    case 'code':
      content = <CodeScene scene={scene} theme={readableTheme} declination={declination} />
      break
    case 'diagramme':
      content = <DiagramScene scene={scene} theme={readableTheme} declination={declination} />
      break
    default: {
      const exhaustive: never = scene.type
      throw new Error(`Unsupported scene type: ${String(exhaustive)}`)
    }
  }

  return <div style={{ width: '100%', height: '100%', ...style }}>{content}</div>
}
