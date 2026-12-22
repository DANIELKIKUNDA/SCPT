import { createElement } from 'react'
import { drawVisuel, model, type Visuel } from './visuel'

export function VisuelSlide({ visuel, p, portrait = false, reduced = false }: { visuel: Visuel; p: number; portrait?: boolean; reduced?: boolean }): JSX.Element {
  const { W, H, shapes } = drawVisuel(visuel, p, portrait, reduced)
  return <svg role="img" aria-label={model(visuel.kind, visuel.source).title} width="100%" height="100%" viewBox={`0 0 ${W} ${H}`} xmlns="http://www.w3.org/2000/svg">
    {shapes.map(({ tag, props, content }, key) => createElement(tag, { ...props, key }, content))}
  </svg>
}
