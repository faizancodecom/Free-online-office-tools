/* Small spreadsheet formula engine: numbers, strings, cell refs, ranges,
   arithmetic, comparisons, concatenation and common functions. */

function tokenize(input) {
  const tokens = []
  let i = 0
  while (i < input.length) {
    const ch = input[i]
    if (/\s/.test(ch)) { i += 1; continue }

    const time = /^(\d{1,2}):(\d{2})(?::(\d{2}))?/.exec(input.slice(i))
    if (time) {
      const hours = Number(time[1]) + Number(time[2]) / 60 + Number(time[3] || 0) / 3600
      tokens.push({ type: 'num', value: hours })
      i += time[0].length
      continue
    }

    const num = /^\d+(?:\.\d+)?/.exec(input.slice(i))
    if (num) {
      tokens.push({ type: 'num', value: Number(num[0]) })
      i += num[0].length
      continue
    }

    if (ch === '"') {
      let text = ''
      i += 1
      let closed = false
      while (i < input.length) {
        if (input[i] === '"' && input[i + 1] === '"') {
          text += '"'
          i += 2
        } else if (input[i] === '"') {
          i += 1
          closed = true
          break
        } else {
          text += input[i]
          i += 1
        }
      }
      if (!closed) throw new Error('Unterminated string')
      tokens.push({ type: 'str', value: text })
      continue
    }

    const ident = /^[A-Za-z_][A-Za-z0-9_.]*/.exec(input.slice(i))
    if (ident) {
      tokens.push({ type: 'id', value: ident[0].toUpperCase() })
      i += ident[0].length
      continue
    }

    const pair = input.slice(i, i + 2)
    if (['<=', '>=', '<>', '=='].includes(pair)) {
      tokens.push({ type: 'op', value: pair === '==' ? '=' : pair })
      i += 2
      continue
    }
    if ('+-*/^&,():<>=%'.includes(ch)) {
      tokens.push({ type: 'op', value: ch })
      i += 1
      continue
    }
    throw new Error(`Unexpected character: ${ch}`)
  }
  tokens.push({ type: 'eof' })
  return tokens
}

const isNumber = (value) => typeof value === 'number' && Number.isFinite(value)
const asNumber = (value) => {
  if (isNumber(value)) return value
  if (typeof value === 'string') {
    const text = value.trim()
    const time = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(text)
    if (time) return Number(time[1]) + Number(time[2]) / 60 + Number(time[3] || 0) / 3600
    if (text !== '' && !Number.isNaN(Number(text))) return Number(text)
  }
  if (typeof value === 'boolean') return value ? 1 : 0
  return 0
}
const numericValue = (value) => {
  if (isNumber(value)) return value
  if (typeof value === 'string') {
    const text = value.trim()
    if (/^\d{1,2}:\d{2}(?::\d{2})?$/.test(text)) return asNumber(text)
    if (text !== '' && !Number.isNaN(Number(text))) return Number(text)
  }
  return null
}
const asText = (value) => {
  if (typeof value === 'string') return value
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE'
  if (isNumber(value)) return String(Math.round(value * 1e10) / 1e10)
  return ''
}
const truthy = (value) =>
  typeof value === 'string' ? value !== '' && value.toUpperCase() !== 'FALSE' : asNumber(value) !== 0

function compare(a, b, operator) {
  const aNumber = numericValue(a)
  const bNumber = numericValue(b)
  const bothNumeric = aNumber !== null && bNumber !== null
  const left = bothNumeric ? aNumber : asText(a).toUpperCase()
  const right = bothNumeric ? bNumber : asText(b).toUpperCase()
  switch (operator) {
    case '=': return left === right
    case '<>': return left !== right
    case '<': return left < right
    case '<=': return left <= right
    case '>': return left > right
    case '>=': return left >= right
    default: return false
  }
}

function flatten(args, context) {
  return args.flatMap((value) => {
    if (value && value.__range) {
      return context.expandRange(value.from, value.to)
    }
    return [value]
  })
}

function numbersFrom(args, context) {
  return flatten(args, context)
    .filter((value) => typeof value !== 'boolean' && numericValue(value) !== null)
    .map(numericValue)
}

function callFunction(name, args, context) {
  switch (name) {
    case 'SUM': return numbersFrom(args, context).reduce((a, b) => a + b, 0)
    case 'AVERAGE': {
      const values = numbersFrom(args, context)
      return values.length ? values.reduce((a, b) => a + b, 0) / values.length : '#DIV/0!'
    }
    case 'MIN': {
      const values = numbersFrom(args, context)
      return values.length ? Math.min(...values) : 0
    }
    case 'MAX': {
      const values = numbersFrom(args, context)
      return values.length ? Math.max(...values) : 0
    }
    case 'COUNT': return numbersFrom(args, context).length
    case 'COUNTA': return flatten(args, context).filter((v) => asText(v) !== '').length
    case 'ROUND': {
      const digits = Math.trunc(asNumber(args[1] ?? 0))
      const factor = 10 ** digits
      return Math.round(asNumber(args[0]) * factor) / factor
    }
    case 'ABS': return Math.abs(asNumber(args[0]))
    case 'IF': return truthy(args[0]) ? (args[1] ?? '') : (args[2] ?? '')
    case 'CONCAT':
    case 'CONCATENATE': return flatten(args, context).map(asText).join('')
    case 'LEN': return asText(args[0]).length
    case 'UPPER': return asText(args[0]).toUpperCase()
    case 'LOWER': return asText(args[0]).toLowerCase()
    default: throw new Error(`Unknown function: ${name}`)
  }
}

class Parser {
  constructor(input, context) {
    this.tokens = tokenize(input)
    this.pos = 0
    this.context = context
  }

  peek() { return this.tokens[this.pos] }
  take() { return this.tokens[this.pos++] }
  isOp(value) { const token = this.peek(); return token.type === 'op' && token.value === value }
  expect(value) {
    if (!this.isOp(value)) throw new Error(`Expected ${value}`)
    this.take()
  }

  parse() {
    const value = this.comparison()
    if (this.peek().type !== 'eof') throw new Error('Unexpected trailing input')
    return value
  }

  comparison() {
    let left = this.concat()
    while (['=', '<>', '<', '<=', '>', '>='].some((op) => this.isOp(op))) {
      const op = this.take().value
      left = compare(left, this.concat(), op)
    }
    return left
  }

  concat() {
    let left = this.additive()
    while (this.isOp('&')) {
      this.take()
      left = asText(left) + asText(this.additive())
    }
    return left
  }

  additive() {
    let left = this.multiplicative()
    while (this.isOp('+') || this.isOp('-')) {
      const op = this.take().value
      const right = this.multiplicative()
      left = op === '+' ? asNumber(left) + asNumber(right) : asNumber(left) - asNumber(right)
    }
    return left
  }

  multiplicative() {
    let left = this.power()
    while (this.isOp('*') || this.isOp('/')) {
      const op = this.take().value
      const right = asNumber(this.power())
      if (op === '/' && right === 0) return '#DIV/0!'
      left = op === '*' ? asNumber(left) * right : asNumber(left) / right
    }
    return left
  }

  power() {
    let left = this.unary()
    if (this.isOp('^')) {
      this.take()
      left = asNumber(left) ** asNumber(this.unary())
    }
    return left
  }

  unary() {
    if (this.isOp('-')) { this.take(); return -asNumber(this.unary()) }
    if (this.isOp('+')) { this.take(); return asNumber(this.unary()) }
    return this.primary()
  }

  primary() {
    const token = this.take()
    if (token.type === 'num' || token.type === 'str') {
      let value = token.value
      while (this.isOp('%')) { this.take(); value = asNumber(value) / 100 }
      return value
    }
    if (token.type === 'id') {
      if (this.isOp('(')) return this.functionCall(token.value)
      if (/^[A-Z]{1,3}\d+$/.test(token.value)) {
        if (this.isOp(':')) {
          this.take()
          const end = this.take()
          if (end.type !== 'id' || !/^[A-Z]{1,3}\d+$/.test(end.value)) throw new Error('Bad range')
          return { __range: true, from: token.value, to: end.value }
        }
        return this.context.getCell(token.value)
      }
      if (token.value === 'TRUE') return true
      if (token.value === 'FALSE') return false
      throw new Error(`Unknown name: ${token.value}`)
    }
    if (token.type === 'op' && token.value === '(') {
      const value = this.comparison()
      this.expect(')')
      return value
    }
    throw new Error('Invalid expression')
  }

  functionCall(name) {
    this.expect('(')
    const args = []
    if (!this.isOp(')')) {
      do {
        args.push(this.comparison())
      } while (this.isOp(',') && (this.take(), true))
    }
    this.expect(')')
    return callFunction(name, args, this.context)
  }
}

export function evaluateFormula(source, context, depth = 0) {
  if (depth > 30) return '#CYCLE!'
  try {
    const value = new Parser(source, context).parse()
    if (typeof value === 'string' && value.startsWith('#')) return value
    if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE'
    if (value && value.__range) return '#VALUE!'
    if (isNumber(value)) return Math.round(value * 1e10) / 1e10
    return asText(value)
  } catch {
    return '#ERROR!'
  }
}
