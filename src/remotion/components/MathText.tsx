import type { CSSProperties } from 'react'
import { fitMath, hasMath, markMath, mathNodes, type MathNode } from '../utils/math-text'

function Nodes({ nodes }: { nodes: MathNode[] }): JSX.Element {
  return <>{nodes.map((node, i) => node.kind === 'text' ? node.value : node.kind === 'root'
    ? <span key={i} style={{ whiteSpace: 'nowrap' }}>√<span style={{ borderTop: '0.06em solid currentColor', padding: '0 0.08em' }}><Nodes nodes={node.body} /></span></span>
    : <span key={i} style={fraction}><span style={{ padding: '0 0.22em 0.06em', borderBottom: '0.06em solid currentColor', whiteSpace: 'nowrap' }}><Nodes nodes={node.top} /></span><span style={{ padding: '0.06em 0.22em 0', whiteSpace: 'nowrap' }}><Nodes nodes={node.bottom} /></span></span>)}</>
}
const fraction: CSSProperties = { display: 'inline-flex', flexDirection: 'column', alignItems: 'center', verticalAlign: 'middle', lineHeight: 1.12, fontSize: '0.86em', margin: '0.08em 0.14em' }
/** Texte de page avec de vraies fractions. */
export function MathText({ text }: { text: string }): JSX.Element {
  const marked = markMath(text)
  return hasMath(marked) ? <Nodes nodes={mathNodes(marked)} /> : <>{text}</>
}
/** Même écriture dans un dessin SVG. Rend null si le texte n’a ni fraction ni racine. */
export function SvgMath({ x, y, text, size, fill, anchor = 'start', width = Infinity, height, weight }: { x: number; y: number; text: string; size: number; fill: string; anchor?: 'start' | 'middle' | 'end'; width?: number; height?: number; weight?: number | string }): JSX.Element | null {
  const marked = markMath(text)
  if (!hasMath(marked)) return null
  const m = fitMath(marked, size, width, height), left = x - (anchor === 'middle' ? m.width / 2 : anchor === 'end' ? m.width : 0)
  return <g transform={`translate(${left} ${y})`} fill={fill} stroke="none">{m.marks.map((p, i) => p.kind === 'text' ? <text key={i} x={p.x} y={p.y} fontSize={p.size} fontWeight={weight} textAnchor="start" textLength={p.width} lengthAdjust="spacing" xmlSpace="preserve">{p.value}</text>
    : p.kind === 'line' ? <line key={i} x1={p.x1} y1={p.y1} x2={p.x2} y2={p.y2} stroke={fill} strokeWidth={p.width} strokeLinecap="round" /> : <path key={i} d={p.d} stroke={fill} strokeWidth={p.width} fill="none" strokeLinejoin="round" strokeLinecap="round" />)}</g>
}
