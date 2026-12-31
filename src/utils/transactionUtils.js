const MONTH_NAMES = [
  'january', 'february', 'march', 'april', 'may', 'june',
  'july', 'august', 'september', 'october', 'november', 'december'
];

const MONTH_SHORT = [
  'jan', 'feb', 'mar', 'apr', 'may', 'jun',
  'jul', 'aug', 'sep', 'oct', 'nov', 'dec'
];

const MONTH_DISPLAY_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
];

const MONTH_DISPLAY_FULL = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const MONTH_LOOKUP = {};
MONTH_NAMES.forEach((name, idx) => {
  MONTH_LOOKUP[name] = idx;
  MONTH_LOOKUP[MONTH_SHORT[idx]] = idx;
});
MONTH_LOOKUP['sept'] = 8;

const TYPE_SYNONYMS = {
  income: 'income',
  incomes: 'income',
  earning: 'income',
  earnings: 'income',
  received: 'income',
  expense: 'expense',
  expenses: 'expense',
  expanse: 'expense',
  expanses: 'expense',
  spent: 'expense',
  spend: 'expense',
  spending: 'expense'
};

export function toLocalDateInputValue(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function toLocalMonthInputValue(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function parseTransactionDate(value) {
  if (!value) return null;
  if (typeof value === 'string') {
    // Handle plain YYYY-MM-DD as local date to avoid UTC midnight shift
    const dateOnlyMatch = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (dateOnlyMatch) {
      return new Date(Number(dateOnlyMatch[1]), Number(dateOnlyMatch[2]) - 1, Number(dateOnlyMatch[3]), 12, 0, 0);
    }
  }
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatTransactionDate(value) {
  const d = parseTransactionDate(value);
  if (!d) return '—';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function isSameDay(a, b) {
  return a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();
}

export function isSameMonth(a, b) {
  return a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth();
}

export function isSameYear(a, b) {
  return a.getFullYear() === b.getFullYear();
}

/**
 * Filter transactions by periodMode: 'all' | 'daily' | 'monthly' | 'yearly'
 * selectedDate: 'YYYY-MM-DD'
 * selectedMonth: 'YYYY-MM'
 * selectedYear: number
 */
export function filterTransactionsByPeriod(transactions, periodMode, selectedDate, selectedMonth, selectedYear) {
  if (!Array.isArray(transactions)) return [];
  if (periodMode === 'all') return transactions;

  if (periodMode === 'daily') {
    const target = parseTransactionDate(selectedDate);
    if (!target) return transactions;
    return transactions.filter((t) => {
      const td = parseTransactionDate(t.date);
      return td && isSameDay(td, target);
    });
  }

  if (periodMode === 'monthly') {
    const match = String(selectedMonth || '').match(/^(\d{4})-(\d{2})$/);
    if (!match) return transactions;
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    return transactions.filter((t) => {
      const td = parseTransactionDate(t.date);
      return td && td.getFullYear() === year && td.getMonth() === month;
    });
  }

  if (periodMode === 'yearly') {
    const year = Number(selectedYear);
    if (!Number.isFinite(year)) return transactions;
    return transactions.filter((t) => {
      const td = parseTransactionDate(t.date);
      return td && td.getFullYear() === year;
    });
  }

  return transactions;
}

/**
 * Get the previous period's transactions for trend comparison.
 */
export function getPreviousPeriodTransactions(transactions, periodMode, selectedDate, selectedMonth, selectedYear) {
  if (!Array.isArray(transactions) || periodMode === 'all') return null;

  if (periodMode === 'daily') {
    const target = parseTransactionDate(selectedDate);
    if (!target) return null;
    const prev = new Date(target.getFullYear(), target.getMonth(), target.getDate() - 1, 12, 0, 0);
    return transactions.filter((t) => {
      const td = parseTransactionDate(t.date);
      return td && isSameDay(td, prev);
    });
  }

  if (periodMode === 'monthly') {
    const match = String(selectedMonth || '').match(/^(\d{4})-(\d{2})$/);
    if (!match) return null;
    const prev = new Date(Number(match[1]), Number(match[2]) - 2, 1, 12, 0, 0);
    return transactions.filter((t) => {
      const td = parseTransactionDate(t.date);
      return td && isSameMonth(td, prev);
    });
  }

  if (periodMode === 'yearly') {
    const prevYear = Number(selectedYear) - 1;
    if (!Number.isFinite(prevYear)) return null;
    return transactions.filter((t) => {
      const td = parseTransactionDate(t.date);
      return td && td.getFullYear() === prevYear;
    });
  }

  return null;
}

export function calculateTotals(transactions) {
  const list = Array.isArray(transactions) ? transactions : [];
  let income = 0;
  let expense = 0;
  for (const t of list) {
    const amt = Number(t.amount) || 0;
    const type = String(t.type || '').toLowerCase();
    if (type === 'income') income += amt;
    else if (type === 'expense') expense += amt;
  }
  return { income, expense, balance: income - expense };
}

export function calculatePercentageChange(current, previous) {
  if (previous === null || previous === undefined) return null;
  if (previous === 0) return current > 0 ? 100 : 0;
  return ((current - previous) / previous) * 100;
}

export function formatPeriodLabel(periodMode, selectedDate, selectedMonth, selectedYear) {
  if (periodMode === 'all') return 'All Time';

  if (periodMode === 'daily') {
    const d = parseTransactionDate(selectedDate);
    if (!d) return 'Selected Day';
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  }

  if (periodMode === 'monthly') {
    const match = String(selectedMonth || '').match(/^(\d{4})-(\d{2})$/);
    if (!match) return 'Selected Month';
    return `${MONTH_DISPLAY_FULL[Number(match[2]) - 1]} ${match[1]}`;
  }

  if (periodMode === 'yearly') {
    return `Year ${selectedYear}`;
  }

  return 'All Time';
}

export function formatPreviousPeriodShortLabel(periodMode) {
  if (periodMode === 'daily') return 'vs prev day';
  if (periodMode === 'monthly') return 'vs prev month';
  if (periodMode === 'yearly') return 'vs prev year';
  return '';
}

export function shiftPeriod(direction, periodMode, selectedDate, selectedMonth, selectedYear) {
  const step = direction >= 0 ? 1 : -1;

  if (periodMode === 'daily') {
    const d = parseTransactionDate(selectedDate) || new Date();
    const next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + step, 12, 0, 0);
    return { selectedDate: toLocalDateInputValue(next) };
  }

  if (periodMode === 'monthly') {
    const match = String(selectedMonth || '').match(/^(\d{4})-(\d{2})$/);
    const y = match ? Number(match[1]) : new Date().getFullYear();
    const m = match ? Number(match[2]) - 1 : new Date().getMonth();
    const next = new Date(y, m + step, 1, 12, 0, 0);
    return { selectedMonth: toLocalMonthInputValue(next) };
  }

  if (periodMode === 'yearly') {
    return { selectedYear: Number(selectedYear) + step };
  }

  return {};
}

export function getAvailableYears(transactions) {
  const currentYear = new Date().getFullYear();
  const years = new Set([currentYear, currentYear - 1]);
  if (Array.isArray(transactions)) {
    for (const t of transactions) {
      const td = parseTransactionDate(t.date);
      if (td) years.add(td.getFullYear());
    }
  }
  return Array.from(years).sort((a, b) => b - a);
}

/**
 * Smart multi-token search matcher.
 * Supports:
 * - "july" / "jul"
 * - "july expense" / "july income" / "july expanse"
 * - "july 2026" / "jul 2026 food"
 * - "2026" / "2025"
 * - "today" / "yesterday" / "this month" / "last month" / "this year" / "last year"
 * - "2026-07-15" / "15/07/2026" / "15 july"
 * - Category, description, type, amount
 */
export function matchesTransactionQuery(transaction, rawQuery) {
  const query = String(rawQuery || '').trim().toLowerCase();
  if (!query) return true;

  const td = parseTransactionDate(transaction.date);
  const category = String(transaction.category || '').toLowerCase();
  const description = String(transaction.description || '').toLowerCase();
  const type = String(transaction.type || '').toLowerCase();
  const amountStr = String(transaction.amount ?? '');

  // Handle common relative date phrases first
  let remaining = query;
  const now = new Date();

  const phraseChecks = [
    {
      regex: /\bthis month\b/g,
      test: () => Boolean(td && isSameMonth(td, now))
    },
    {
      regex: /\blast month\b/g,
      test: () => {
        const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        return Boolean(td && isSameMonth(td, lastMonth));
      }
    },
    {
      regex: /\bthis year\b/g,
      test: () => Boolean(td && isSameYear(td, now))
    },
    {
      regex: /\blast year\b/g,
      test: () => Boolean(td && td.getFullYear() === now.getFullYear() - 1)
    },
    {
      regex: /\btoday\b/g,
      test: () => Boolean(td && isSameDay(td, now))
    },
    {
      regex: /\byesterday\b/g,
      test: () => {
        const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
        return Boolean(td && isSameDay(td, yesterday));
      }
    }
  ];

  for (const check of phraseChecks) {
    if (check.regex.test(remaining)) {
      if (!check.test()) return false;
      remaining = remaining.replace(check.regex, ' ');
    }
  }

  // Handle explicit ISO date YYYY-MM-DD
  const isoDateMatch = remaining.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/);
  if (isoDateMatch) {
    const [, y, m, d] = isoDateMatch;
    if (!td || td.getFullYear() !== Number(y) || td.getMonth() !== Number(m) - 1 || td.getDate() !== Number(d)) {
      return false;
    }
    remaining = remaining.replace(isoDateMatch[0], ' ');
  }

  // Handle DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = remaining.match(/\b(\d{1,2})[/-](\d{1,2})[/-](\d{4})\b/);
  if (dmyMatch) {
    const [, d, m, y] = dmyMatch;
    if (!td || td.getFullYear() !== Number(y) || td.getMonth() !== Number(m) - 1 || td.getDate() !== Number(d)) {
      return false;
    }
    remaining = remaining.replace(dmyMatch[0], ' ');
  }

  const tokens = remaining.split(/[\s,]+/).filter(Boolean);
  if (tokens.length === 0) return true;

  const dateFullText = td
    ? `${MONTH_NAMES[td.getMonth()]} ${MONTH_SHORT[td.getMonth()]} ${td.getDate()} ${td.getFullYear()} ${toLocalDateInputValue(td)}`
    : '';

  const hasMonthToken = tokens.some((tok) => MONTH_LOOKUP[tok] !== undefined);

  for (const token of tokens) {
    // Month match (e.g. "july", "jul")
    if (MONTH_LOOKUP[token] !== undefined) {
      if (!td || td.getMonth() !== MONTH_LOOKUP[token]) return false;
      continue;
    }

    // Type synonym match (e.g. "expense", "expanse", "income")
    if (TYPE_SYNONYMS[token]) {
      if (type !== TYPE_SYNONYMS[token]) return false;
      continue;
    }

    // 4-digit year match (e.g. "2026")
    if (/^(19|20)\d{2}$/.test(token)) {
      const yearNum = Number(token);
      if (!(td && td.getFullYear() === yearNum) && !amountStr.includes(token)) {
        return false;
      }
      continue;
    }

    // 1-2 digit day match when combined with a month (e.g. "15 july")
    if (hasMonthToken && /^(0?[1-9]|[12]\d|3[01])$/.test(token)) {
      const dayNum = Number(token);
      if (!(td && td.getDate() === dayNum) && !amountStr.includes(token)) {
        return false;
      }
      continue;
    }

    // Fallback: match across category, description, type, amount, or formatted date
    const matchesField =
      category.includes(token) ||
      description.includes(token) ||
      type.includes(token) ||
      amountStr.includes(token) ||
      dateFullText.includes(token);

    if (!matchesField) return false;
  }

  return true;
}

/**
 * Build chart series appropriate for the active view mode.
 */
export function buildCashFlowSeries(transactions, periodMode, selectedDate, selectedMonth, selectedYear, userCreatedAt, hasSearchQuery = false) {
  const list = Array.isArray(transactions) ? transactions : [];

  // Daily mode (when not overridden by search): show Previous Day vs Selected Day
  if (!hasSearchQuery && periodMode === 'daily') {
    const target = parseTransactionDate(selectedDate) || new Date();
    const prev = new Date(target.getFullYear(), target.getMonth(), target.getDate() - 1, 12, 0, 0);
    const days = [prev, target];
    return days.map((d) => {
      const dayTx = list.filter((t) => {
        const td = parseTransactionDate(t.date);
        return td && isSameDay(td, d);
      });
      const totals = calculateTotals(dayTx);
      return {
        name: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        income: Math.round(totals.income),
        expense: Math.round(totals.expense)
      };
    });
  }

  // Monthly mode (when not overridden by search): day-by-day for the selected month
  if (!hasSearchQuery && periodMode === 'monthly') {
    const match = String(selectedMonth || '').match(/^(\d{4})-(\d{2})$/);
    const year = match ? Number(match[1]) : new Date().getFullYear();
    const month = match ? Number(match[2]) - 1 : new Date().getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const buckets = Array.from({ length: daysInMonth }, (_, i) => ({
      name: `${i + 1}`,
      income: 0,
      expense: 0
    }));

    for (const t of list) {
      const td = parseTransactionDate(t.date);
      if (!td || td.getFullYear() !== year || td.getMonth() !== month) continue;
      const idx = td.getDate() - 1;
      const amt = Number(t.amount) || 0;
      const type = String(t.type || '').toLowerCase();
      if (type === 'income') buckets[idx].income += amt;
      else if (type === 'expense') buckets[idx].expense += amt;
    }

    return buckets.map((b) => ({
      ...b,
      income: Math.round(b.income),
      expense: Math.round(b.expense)
    }));
  }

  // Yearly mode (when not overridden by search): Jan - Dec for selected year
  if (!hasSearchQuery && periodMode === 'yearly') {
    const year = Number(selectedYear) || new Date().getFullYear();
    const buckets = MONTH_DISPLAY_SHORT.map((name) => ({ name, income: 0, expense: 0 }));

    for (const t of list) {
      const td = parseTransactionDate(t.date);
      if (!td || td.getFullYear() !== year) continue;
      const amt = Number(t.amount) || 0;
      const type = String(t.type || '').toLowerCase();
      if (type === 'income') buckets[td.getMonth()].income += amt;
      else if (type === 'expense') buckets[td.getMonth()].expense += amt;
    }

    return buckets.map((b) => ({
      ...b,
      income: Math.round(b.income),
      expense: Math.round(b.expense)
    }));
  }

  // All-time or search mode: dynamic month range with year-aware labels
  const now = new Date();
  const txDates = list.map((t) => parseTransactionDate(t.date)).filter(Boolean);

  if (hasSearchQuery && txDates.length > 0) {
    const minDate = new Date(Math.min(...txDates));
    const maxDate = new Date(Math.max(...txDates));
    return buildMonthRangeSeries(list, minDate, maxDate);
  }

  const signupDate = userCreatedAt ? parseTransactionDate(userCreatedAt) || now : now;
  const allDates = [
    new Date(signupDate.getFullYear(), signupDate.getMonth() - 1, 1),
    new Date(now.getFullYear(), now.getMonth() + 1, 1),
    ...txDates
  ];

  const minDate = new Date(Math.min(...allDates));
  const maxDate = new Date(Math.max(...allDates));
  return buildMonthRangeSeries(list, minDate, maxDate);
}

function buildMonthRangeSeries(transactions, minDate, maxDate) {
  const startY = minDate.getFullYear();
  const startM = minDate.getMonth();
  const targetY = maxDate.getFullYear();
  const targetM = maxDate.getMonth();
  const spansMultipleYears = startY !== targetY;

  const months = [];
  let y = startY;
  let m = startM;
  while (y < targetY || (y === targetY && m <= targetM)) {
    const label = spansMultipleYears
      ? `${MONTH_DISPLAY_SHORT[m]} '${String(y).slice(-2)}`
      : MONTH_DISPLAY_SHORT[m];
    months.push({ year: y, month: m, name: label, income: 0, expense: 0 });
    m++;
    if (m > 11) {
      m = 0;
      y++;
    }
  }

  const indexMap = new Map(months.map((item, idx) => [`${item.year}-${item.month}`, idx]));
  for (const t of transactions) {
    const td = parseTransactionDate(t.date);
    if (!td) continue;
    const idx = indexMap.get(`${td.getFullYear()}-${td.getMonth()}`);
    if (idx === undefined) continue;
    const amt = Number(t.amount) || 0;
    const type = String(t.type || '').toLowerCase();
    if (type === 'income') months[idx].income += amt;
    else if (type === 'expense') months[idx].expense += amt;
  }

  return months.map(({ name, income, expense }) => ({
    name,
    income: Math.round(income),
    expense: Math.round(expense)
  }));
}
