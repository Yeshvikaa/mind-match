export type ReactorMode =
  | 'target_24'
  | 'operator_master'
  | 'reactor_balance'
  | 'equation_hacker'
  | 'number_sequence'
  | 'calculation_rush';

export type OpSymbol = '+' | '-' | '*' | '/';

export type ExprToken =
  | { type: 'num'; value: number; tileId?: number }
  | { type: 'op'; value: OpSymbol }
  | { type: 'paren'; value: '(' | ')' };

export const REACTOR_MODES: Array<{ id: ReactorMode; label: string }> = [
  { id: 'target_24', label: 'Target 24' },
  { id: 'operator_master', label: 'Op Master' },
  { id: 'reactor_balance', label: 'Balance' },
  { id: 'equation_hacker', label: 'Eq Hacker' },
  { id: 'number_sequence', label: 'Sequence' },
  { id: 'calculation_rush', label: 'Calc Rush' },
];

export interface EvalResult {
  ok: boolean;
  value: number | null;
  error?: string;
}

/**
 * Safe recursive-descent mathematical expression evaluator (no eval).
 * Enforces operator precedence: () > * / > + -
 * Validates division by zero and malformed syntax.
 */
export const evaluateExpression = (tokens: ExprToken[]): EvalResult => {
  if (tokens.length === 0) {
    return { ok: false, value: null, error: 'Add numbers & operators to build an equation.' };
  }

  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  const parseExpr = (): number => {
    let left = parseTerm();
    while (peek()?.type === 'op' && (peek()!.value === '+' || peek()!.value === '-')) {
      const op = consume() as { type: 'op'; value: OpSymbol };
      const right = parseTerm();
      left = op.value === '+' ? left + right : left - right;
    }
    return left;
  };

  const parseTerm = (): number => {
    let left = parseFactor();
    while (peek()?.type === 'op' && (peek()!.value === '*' || peek()!.value === '/')) {
      const op = consume() as { type: 'op'; value: OpSymbol };
      const right = parseFactor();
      if (op.value === '/') {
        if (Math.abs(right) < 1e-9) {
          throw new Error('Division by zero is invalid.');
        }
        left = left / right;
      } else {
        left = left * right;
      }
    }
    return left;
  };

  const parseFactor = (): number => {
    const tok = peek();
    if (!tok) {
      throw new Error('Incomplete expression.');
    }
    if (tok.type === 'paren' && tok.value === '(') {
      consume();
      const val = parseExpr();
      const closing = peek();
      if (!closing || closing.type !== 'paren' || closing.value !== ')') {
        throw new Error('Missing closing parenthesis ")".');
      }
      consume();
      return val;
    }
    if (tok.type === 'num') {
      consume();
      return tok.value;
    }
    throw new Error('Expected a number or "(".');
  };

  try {
    const raw = parseExpr();
    if (pos < tokens.length) {
      return { ok: false, value: null, error: 'Unexpected token in expression.' };
    }
    if (!Number.isFinite(raw)) {
      return { ok: false, value: null, error: 'Non-finite result.' };
    }
    const rounded = Math.abs(raw - Math.round(raw)) < 1e-6 ? Math.round(raw) : Number(raw.toFixed(2));
    return { ok: true, value: rounded };
  } catch (err: any) {
    return { ok: false, value: null, error: err?.message || 'Invalid expression.' };
  }
};

export interface ReactorPuzzle {
  mode: ReactorMode;
  targets: number[];
  numbers: number[];
  allowedOps: OpSymbol[];
  allowParens: boolean;
  requireAllNumbers: boolean;
  hint: string;
  // For quiz/hack sub-modes
  promptText?: string;
  choices?: string[];
  expectedChoice?: string;
}

const TARGET_24_BANK = [
  { nums: [4, 6, 2, 1], hint: '(4 × 6) × (2 - 1) = 24' },
  { nums: [6, 6, 6, 6], hint: '6 + 6 + 6 + 6 = 24' },
  { nums: [2, 3, 4, 8], hint: '(8 - 2) × 4 × ... or (8 ÷ 2) × (4 + 2) -> try (8 - 4) × (3 × 2) = 24!' },
  { nums: [3, 5, 7, 1], hint: '(5 + 7) × (3 - 1) = 24' },
  { nums: [1, 3, 4, 6], hint: '6 ÷ (1 - 3 ÷ 4) = 24' },
  { nums: [5, 5, 5, 1], hint: '(5 - 1 ÷ 5) × 5 = 24' },
];

export const buildReactorPuzzle = (level: number, mode: ReactorMode, round = 1): ReactorPuzzle => {
  if (mode === 'target_24') {
    const pick = TARGET_24_BANK[(level + round) % TARGET_24_BANK.length];
    return {
      mode,
      targets: [24],
      numbers: pick.nums,
      allowedOps: ['+', '-', '*', '/'],
      allowParens: true,
      requireAllNumbers: true,
      hint: pick.hint,
    };
  }

  if (mode === 'operator_master') {
    const a = 3 + ((level + round) % 6);
    const b = 2 + ((level * 2 + round) % 5);
    const c = level >= 12 ? -2 : 4;
    const target = a * b + c;
    return {
      mode,
      targets: [target],
      numbers: [a, b, c, 1 + (level % 3)],
      allowedOps: level >= 12 ? ['+', '*'] : ['+', '-', '*'],
      allowParens: level >= 8,
      requireAllNumbers: false,
      hint: `Restricted operators active! Try (${a} × ${b}) + ${c} = ${target}.`,
    };
  }

  if (mode === 'reactor_balance') {
    const a = 4 + (level % 5);
    const b = 3 + ((level + 1) % 4);
    const c = 2 + (level % 3);
    const t1 = a * b + c;
    const t2 = a + b * c;
    return {
      mode,
      targets: [t1, t2],
      numbers: [a, b, c, 1],
      allowedOps: ['+', '-', '*'],
      allowParens: true,
      requireAllNumbers: false,
      hint: `Target 1: ${a}×${b}+${c}=${t1}. Target 2: ${a}+${b}×${c}=${t2}.`,
    };
  }

  if (mode === 'equation_hacker') {
    const a = 4 + ((level + round) % 8);
    const b = 2 + ((level + round * 2) % 7);
    const c = 3 + (level % 6);
    const rhs = a * b + c;
    return {
      mode,
      targets: [rhs],
      numbers: [],
      allowedOps: [],
      allowParens: false,
      requireAllNumbers: false,
      promptText: `${a} × [ ? ] + ${c} = ${rhs}`,
      expectedChoice: String(b),
      choices: [b, b + 1, b - 1, b + 2].map(String).sort(() => Math.random() - 0.5),
      hint: `Subtract ${c} from ${rhs}, then divide by ${a}.`,
    };
  }

  if (mode === 'number_sequence') {
    const a = 2 + (level % 5);
    const d = 2 + ((level + round) % 4);
    const t1 = a;
    const t2 = t1 + d;
    const t3 = t2 + 2 * d;
    const t4 = t3 + 3 * d;
    const ans = t4 + 4 * d;
    return {
      mode,
      targets: [ans],
      numbers: [],
      allowedOps: [],
      allowParens: false,
      requireAllNumbers: false,
      promptText: `${t1},  ${t2},  ${t3},  ${t4},  [ ? ]`,
      expectedChoice: String(ans),
      choices: [ans, ans + d, ans - d, ans + 3].map(String).sort(() => Math.random() - 0.5),
      hint: `Step increases by +${d} each turn (+${d}, +${2 * d}, +${3 * d}, +${4 * d}).`,
    };
  }

  // Calculation Rush
  const x = 6 + ((level * 2 + round * 3) % 15);
  const y = 2 + ((level + round) % 7);
  const ans = x * y + (round % 2 === 0 ? 5 : -3);
  const expr = `${x} × ${y} ${round % 2 === 0 ? '+ 5' : '- 3'}`;
  return {
    mode,
    targets: [ans],
    numbers: [],
    allowedOps: [],
    allowParens: false,
    requireAllNumbers: false,
    promptText: `${expr} = ?`,
    expectedChoice: String(ans),
    choices: [ans, ans + 4, ans - 2, ans + 8].map(String).sort(() => Math.random() - 0.5),
    hint: `Multiply ${x} × ${y} first, then apply the offset.`,
  };
};
