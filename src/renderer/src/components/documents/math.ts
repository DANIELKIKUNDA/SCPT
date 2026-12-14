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
      if (children.some((c) => c.localName === 'deg' && c.textContent?.trim())) throw Error()
      return '√(' + part('e') + ')'
    }
    if (!['oMath', 'r', 'e', 'num', 'den', 'sup', 'sub'].includes(tag)) throw Error()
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
