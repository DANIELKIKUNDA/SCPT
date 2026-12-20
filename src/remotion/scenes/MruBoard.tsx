import { fmt, sample, type Motion } from './mru'

interface Props {
  model: Motion
  fraction: number
  portrait?: boolean
  title?: string | null
}

export function MruBoard({ model, fraction, portrait, title }: Props) {
  const { t, velocity, x, end, distance, position, initial, progress } = sample(model, fraction)
  const w = portrait ? 800 : 1240
  const h = portrait ? 1060 : 680
  const left = 150
  const right = w - 100
  const road = portrait ? 360 : 274
  const graph = road + 124
  const base = h - 66
  const px = (n: number) => left + n * (right - left)
  const py = (n: number) => base - n * (base - graph)
  const low = Math.min(model.origin, end)
  const high = Math.max(model.origin, end)
  const mint = '#5ce3ce'
  const gold = '#ffcf58'
  const axis = '#6584a3'
  const heading = title?.trim() || 'Mouvement rectiligne uniforme'
  const formula = 'x(t) = ' + fmt(model.origin) + (velocity < 0 ? ' − ' : ' + ') + fmt(Math.abs(velocity)) + ' t'
  const exact = Math.abs(velocity * 100 - Math.round(velocity * 100)) < 1e-8
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" height="100%" role="img"
      aria-label={'MRU à ' + fmt(t) + ' s, position ' + fmt(x) + ' m, distance ' + fmt(distance) + ' m'}
      style={{ display: 'block', background: '#091b30', fontFamily: 'Segoe UI, Arial, sans-serif' }}
      fill="#f6f9ff" fontSize={26} fontWeight={600}>
      <text x={40} y={48} fill={mint} fontSize={24}>PHYSIQUE   /   MRU</text>
      <text x={w-40} y={48} textAnchor="end">{fmt(model.kmh)} km/h</text>
      <text x={40} y={105} fontSize={40}>{heading.length > (portrait ? 31 : 49)
        ? heading.slice(0, portrait ? 28 : 46) + '…' : heading}</text>
      <text x={40} y={157} fill={mint} fontSize={34}>{exact ? formula : formula.replace('=', '≈')}</text>
      <text x={portrait ? 40 : w-40} y={portrait ? 213 : 157} textAnchor={portrait ? 'start' : 'end'}
        fill={gold} fontSize={portrait ? 27 : 30}>{fmt(t)} s   ·   x = {fmt(x)} m   ·   d = {fmt(distance)} m</text>
      <path d={`M${left} ${road}H${right}`} stroke={axis} strokeWidth={6} />
      <path d={`M${px(initial)} ${road}H${px(position)}`} stroke={mint} strokeWidth={7} />
      <g transform={`translate(${px(position)} ${road-15}) scale(${velocity < 0 ? -1 : 1} 1)`}>
        <path d="M-55 0v-17l20-8 19-23h37l21 22 20 7V0Z" fill={gold}/>
        <path d="M-25-26l14-17H0v17Zm31 0v-17h12l15 17Z" fill="#102b45"/>
        {[-32,38].map(cx => <circle key={cx} cx={cx} cy={1} r={11} stroke="#162f4a" strokeWidth={6}/>)}
      </g>
      <g textAnchor="middle">
        {high === low ? <text x={px(0.5)} y={road+38}>{fmt(low)} m</text> : <>
          <text x={left} y={road+38}>{fmt(low)} m</text>
          <text x={right} y={road+38}>{fmt(high)} m</text>
        </>}
      </g>
      <text x={40} y={graph-38} fill={mint}>Position (m)</text>
      {[0, 0.25, 0.5, 0.75, 1].map(n => <path key={n} stroke="#28425c"
        d={`M${px(n)} ${graph}V${base} M${left} ${py(n)}H${right}`} />)}
      <path d={`M${left} ${graph}V${base}H${right}`} stroke={axis} strokeWidth={3} fill="none"/>
      <g textAnchor="end" fontSize={23}>
        <text x={left-12} y={py(initial)+7}>{fmt(model.origin)}</text>
        {low !== high && <text x={left-12} y={py(1-initial)+7}>{fmt(end)}</text>}
      </g>
      <path d={`M${left} ${py(position)}H${px(progress)}V${base}`} stroke={gold} strokeWidth={2} strokeDasharray="8 7" fill="none"/>
      <path d={`M${left} ${py(initial)}L${px(progress)} ${py(position)}`} stroke={mint} strokeWidth={6}/>
      <circle cx={px(progress)} cy={py(position)} r={10} fill={gold}/>
      <text x={left} y={base+38} textAnchor="middle">0</text>
      <text x={px(0.5)} y={base+38} textAnchor="middle">Temps (s)</text>
      <text x={right} y={base+38} textAnchor="middle">{fmt(model.seconds)}</text>
    </svg>
  )
}
