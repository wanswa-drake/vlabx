export class FormulaError extends Error {}

type Token =
  | { kind: 'num'; value: number }
  | { kind: 'name'; value: string }
  | { kind: 'op'; value: string };

const FUNCTIONS: Record<string, (x: number) => number> = {
  sqrt: Math.sqrt,
  abs: Math.abs,
  ln: Math.log,
  log: Math.log10,
  // angles are in degrees, as on a school calculator
  sin: (x) => Math.sin((x * Math.PI) / 180),
  cos: (x) => Math.cos((x * Math.PI) / 180),
  tan: (x) => Math.tan((x * Math.PI) / 180),
  asin: (x) => (Math.asin(x) * 180) / Math.PI,
  acos: (x) => (Math.acos(x) * 180) / Math.PI,
  atan: (x) => (Math.atan(x) * 180) / Math.PI,
};

// Let students type the symbols they know
function normalise(src: string): string {
  return src
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/[−–]/g, '-')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3');
}

function tokenize(src: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) {
      i++;
    } else if (/[0-9.]/.test(ch)) {
      const m = /^(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/.exec(src.slice(i));
      if (!m) throw new FormulaError(`Unexpected "${ch}"`);
      tokens.push({ kind: 'num', value: parseFloat(m[0]) });
      i += m[0].length;
    } else if (/[A-Za-z]/.test(ch)) {
      const m = /^[A-Za-z]+/.exec(src.slice(i));
      const word = m ? m[0] : ch;
      tokens.push({ kind: 'name', value: word });
      i += word.length;
    } else if ('+-*/^()'.includes(ch)) {
      tokens.push({ kind: 'op', value: ch });
      i++;
    } else {
      throw new FormulaError(`Unexpected "${ch}"`);
    }
  }
  return tokens;
}

// Evaluates a formula such as "A/B" or "sqrt(A^2 + B^2)".
// `lookup` gives the value of a column letter (it may return NaN for an empty cell).
export function evaluateFormula(src: string, lookup: (letter: string) => number): number {
  const tokens = tokenize(normalise(src));
  let pos = 0;

  const opAt = (v: string) => {
    const t = tokens[pos];
    return t !== undefined && t.kind === 'op' && t.value === v;
  };

  function expr(): number {
    let left = term();
    while (opAt('+') || opAt('-')) {
      const plus = opAt('+');
      pos++;
      const right = term();
      left = plus ? left + right : left - right;
    }
    return left;
  }

  function term(): number {
    let left = unary();
    while (opAt('*') || opAt('/')) {
      const times = opAt('*');
      pos++;
      const right = unary();
      left = times ? left * right : left / right;
    }
    return left;
  }

  function unary(): number {
    if (opAt('-')) { pos++; return -unary(); }
    if (opAt('+')) { pos++; return unary(); }
    return power();
  }

  function power(): number {
    const base = primary();
    if (opAt('^')) {
      pos++;
      return Math.pow(base, unary());
    }
    return base;
  }

  function primary(): number {
    const t = tokens[pos++];
    if (!t) throw new FormulaError('The formula ends too early');
    if (t.kind === 'num') return t.value;
    if (t.kind === 'op' && t.value === '(') {
      const v = expr();
      if (!opAt(')')) throw new FormulaError('Missing )');
      pos++;
      return v;
    }
    if (t.kind === 'name') {
      if (t.value.length === 1) return lookup(t.value.toUpperCase());
      const fn = FUNCTIONS[t.value.toLowerCase()];
      if (!fn) throw new FormulaError(`Unknown name "${t.value}"`);
      if (!opAt('(')) throw new FormulaError(`${t.value} needs brackets, for example ${t.value}(A)`);
      pos++;
      const arg = expr();
      if (!opAt(')')) throw new FormulaError('Missing )');
      pos++;
      return fn(arg);
    }
    throw new FormulaError('Unexpected symbol');
  }

  const result = expr();
  if (pos < tokens.length) throw new FormulaError('Unexpected symbol after the formula');
  return result;
}