// Keep group boundaries explicit. Unknown OMML must never turn into a plausible wrong answer.
export function linearMath(root: Element): string {
  const unknown = '[Formule à vérifier]'
  function parse(el: Element, depth: number): string {
    if (depth > 32) throw Error()
    const children = Array.from(el.children)
    const part = (name: string) => {
      const child = children.find((c) => c.localName === name)
      if (!child) throw Error()
      return parse(child, depth + 1)
    }
    const tag = el.localName
    if (tag === 't') {
      if (el.parentElement?.localName !== 'r') throw Error()
      return el.textContent ?? ''
    }
    const list = (name: string) => children.filter((c) => c.localName === name)
    if (tag === 'm') {
      const rows = list('mr')
      if (!rows.length || rows.length > 20) throw Error()
      let width = 0
      const lines = rows.map((row) => {
        const cells = Array.from(row.children).filter((c) => c.localName === 'e')
        if (!cells.length || cells.length > 20 || (width && width !== cells.length)) throw Error()
        width = cells.length
        return '[' + cells.map((cell) => parse(cell, depth + 1)).join(' ; ') + ']'
      })
      return '[' + lines.join(' ; ') + ']'
    }
    if (tag === 'd') {
      if (list('e').length !== 1) throw Error()
      const char = (name: string, fallback: string) => {
        const prop = list('dPr')[0]
        if (!prop) return fallback
        const symbol = Array.from(prop.children).find((item) => item.localName === name)
        if (!symbol) return fallback
        return (
          Array.from(symbol.attributes).find((attr) => attr.localName === 'val')?.value ?? fallback
        )
      }
      const a = char('begChr', '('),
        b = char('endChr', ')')
      if (!['()', '[]', '{}', '||', '⌊⌋', '⌈⌉'].includes(a + b) || a.length !== 1 || b.length !== 1)
        throw Error()
      return a + part('e') + b
    }
    if (tag === 'sSubSup') return '(' + part('e') + ')_(' + part('sub') + ')^(' + part('sup') + ')'
    if (tag === 'func') return part('fName') + '(' + part('e') + ')'
    if (tag === 'f') {
      const kind = el.getElementsByTagNameNS('*', 'type')[0]
      if (
        kind &&
        Array.from(kind.attributes).some((a) => a.localName === 'val' && a.value === 'noBar')
      )
        throw Error()
      const a = part('num'),
        b = part('den')
      if (el.parentElement === root && /^[0-9]+$/.test(a) && /^[0-9]+$/.test(b))
        return a + ' / ' + b
      return '((' + a + ') / (' + b + '))'
    }
    if (tag === 'sSup') return '(' + part('e') + ')^(' + part('sup') + ')'
    if (tag === 'sSub') return '(' + part('e') + ')_(' + part('sub') + ')'
    if (tag === 'rad') {
      if (list('deg').some((c) => c.textContent?.trim())) {
        const n = part('deg')
        if (!/^[1-9][0-9]*$/.test(n)) throw Error()
        return 'racine(' + n + ' ; ' + part('e') + ')'
      }
      return '√(' + part('e') + ')'
    }
    if (!['oMath', 'r', 'e', 'fName', 'deg', 'num', 'den', 'sup', 'sub'].includes(tag))
      throw Error()
    const text = children
      .filter((c) => c.localName !== 'rPr')
      .map((c) => parse(c, depth + 1))
      .join('')
    if (!text.trim()) throw Error()
    return text
  }
  try {
    return parse(root, 0)
  } catch {
    return unknown
  }
}
