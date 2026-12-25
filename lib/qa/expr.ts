// Arithmetic for the question QA checks (lib/qa/check.ts, scripts/qa/*). A model translates a
// calculation question into an expression; this evaluates it, so the arithmetic is done in
// code, never by the model.

// Numbers, + - * / ** % ( ) and a whitelist of functions. Anything else throws, so a
// model-written expression can't run code.
const FUNCS: Record<string, (...a: number[]) => number> = {
  sqrt: Math.sqrt, sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan, atan2: Math.atan2,
  log: Math.log, log10: Math.log10, exp: Math.exp, abs: Math.abs, min: Math.min, max: Math.max, round: Math.round, pow: Math.pow,
  rad: (d: number) => d * Math.PI / 180, deg: (r: number) => r * 180 / Math.PI,
}

export function evalExpr(src: string): number {
  const clean = src.replace(/Math\./g, '')
  const toks = clean.match(/\d+\.?\d*(?:e[+-]?\d+)?|\*\*|[A-Za-z_][A-Za-z_0-9]*|[-+*/%(),]/g)
  if (!toks || toks.join('') !== clean.replace(/\s+/g, '')) throw new Error(`bad expression: ${src}`)
  let p = 0
  const peek = () => toks[p], next = () => toks[p++]
  const primary = (): number => {
    const t = next()
    if (t === '(') { const v = add(); if (next() !== ')') throw new Error('missing )'); return v }
    if (t === '-') return -primary()
    if (t === '+') return primary()
    if (t === 'PI') return Math.PI
    if (/^[A-Za-z_][A-Za-z_0-9]*$/.test(t)) {
      const f = FUNCS[t]; if (!f || next() !== '(') throw new Error(`unknown ${t}`)
      const args = [add()]; while (peek() === ',') { next(); args.push(add()) }
      if (next() !== ')') throw new Error('missing )'); return f(...args)
    }
    const v = Number(t); if (Number.isNaN(v)) throw new Error(`bad token ${t}`); return v
  }
  const pow = (): number => { const b = primary(); if (peek() === '**') { next(); return b ** pow() } return b }
  const mul = (): number => { let v = pow(); while (['*', '/', '%'].includes(peek())) { const o = next(); const r = pow(); v = o === '*' ? v * r : o === '/' ? v / r : v % r } return v }
  const add = (): number => { let v = mul(); while (peek() === '+' || peek() === '-') { const o = next(); const r = mul(); v = o === '+' ? v + r : v - r } return v }
  const v = add(); if (p !== toks.length) throw new Error(`trailing tokens in ${src}`)
  return v
}

// First number in an option ("approximately 1,800 ft" -> 1800; "ISA − 3.5°C" -> -3.5). A sign
// may be separated by a space, but not when it joins two numbers ("10 - 5").
export function firstNumber(s: string): number | null {
  const m = s.replace(/[−–]/g, '-').match(/(?:(?<![\d.]\s?)([-+])\s?)?(\d[\d,]*\.?\d*)/)
  return m ? Number((m[1] === '-' ? '-' : '') + m[2].replace(/,/g, '')) : null
}

export type Opt = { l: string; t: string; c: boolean }

// Is the keyed option the closest to any computed value, within tolerance (1° for
// temperatures, else 3%)? Options sharing the closest number all count as closest: those differ
// only in words, which the blind answer judges.
export function judgeCalculation(questionText: string, options: Opt[], values: number[]): { verdict: 'ok' | 'key_not_closest' | 'key_closest_but_too_far' | 'unscorable'; closest: string[] } {
  const key = options.find(o => o.c)
  const nums = options.map(o => firstNumber(o.t))
  const closest: string[] = []
  if (!key || firstNumber(key.t) == null) return { verdict: 'unscorable', closest }
  const temp = /°|deg|temperature|ISA/i.test(questionText + key.t)
  let pass = false
  for (const v of values) {
    const bd = Math.min(...nums.filter((n): n is number => n != null).map(n => Math.abs(n - v)))
    const tied = options.filter((_, i) => nums[i] != null && Math.abs(Math.abs(nums[i]! - v) - bd) < 1e-9).map(o => o.l)
    closest.push(tied.join('/'))
    const tol = temp && Math.abs(v) < 200 ? 1 : Math.max(Math.abs(v) * 0.03, 0.5)
    if (tied.includes(key.l) && bd <= tol + 1e-9) pass = true
  }
  if (pass) return { verdict: 'ok', closest }
  return { verdict: closest.some(c => c.split('/').includes(key.l)) ? 'key_closest_but_too_far' : 'key_not_closest', closest }
}
