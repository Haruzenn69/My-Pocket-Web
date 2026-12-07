import { AppError } from './errors.js';
import { dateRange, parseIsoDate } from './dates.js';

export const BACKUP_FORMAT_VERSION = 1;
export const CONFLICT_STRATEGIES = ['skip', 'merge', 'replace'];

/** Identity of a period inside a backup: title plus its date range. */
export function backupConflictKey(title, startDate, endDate) {
  return `${title.trim().toLowerCase()}\u0000${startDate}\u0000${endDate}`;
}

function mapBudget(row) {
  return {
    id: Number(row.id),
    title: row.title,
    startDate: row.startDate,
    endDate: row.endDate,
    income: Number(row.income),
    archived: Number(row.archived) === 1,
  };
}

function signature(name, amount, date) {
  return `${String(name).trim().toLowerCase()}\u0000${amount}\u0000${date}`;
}

function localExpenseCounts(rows) {
  const counts = new Map();
  for (const row of rows) {
    const key = signature(row.name, Number(row.amount), row.date);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}

function countMissingExpenses(localRows, backupExpenses) {
  const remaining = localExpenseCounts(localRows);
  let missing = 0;
  for (const expense of backupExpenses) {
    const key = signature(expense.name, expense.amount, expense.date);
    const available = remaining.get(key) ?? 0;
    if (available > 0) {
      remaining.set(key, available - 1);
    } else {
      missing++;
    }
  }
  return missing;
}

/** All budget and expense persistence goes through this class. */
export class BudgetRepository {
  constructor(db) {
    this.db = db;
  }

  transaction(fn) {
    this.db.exec('BEGIN');
    try {
      const result = fn();
      this.db.exec('COMMIT');
      return result;
    } catch (error) {
      try {
        this.db.exec('ROLLBACK');
      } catch {
        // Ignore rollback failures so the original error surfaces.
      }
      throw error;
    }
  }

  /** Active periods first, then archived history, newest first inside each. */
  getBudgets() {
    return this.db
      .prepare('SELECT * FROM budgets ORDER BY archived ASC, id DESC')
      .all()
      .map(mapBudget);
  }

  getBudget(id) {
    const row = this.db.prepare('SELECT * FROM budgets WHERE id = ?').get(id);
    return row ? mapBudget(row) : null;
  }

  /** The newest period that is still open for editing. */
  getActiveBudget() {
    const row = this.db
      .prepare('SELECT * FROM budgets WHERE archived = 0 ORDER BY id DESC LIMIT 1')
      .get();
    return row ? mapBudget(row) : null;
  }

  /** The leftover money of the active period, or null when none exists. */
  getCarryOver() {
    const budget = this.getActiveBudget();
    if (!budget) return null;
    const spent = this.totalExpenses(budget.id);
    return { amount: budget.income - spent, fromTitle: budget.title };
  }

  /**
   * Creates a period. If another period is still active, its leftover money is
   * added to the new income and the old period is archived.
   */
  createBudget({ title, startDate, endDate, income }) {
    return this.transaction(() => {
      let finalIncome = income;
      const active = this.getActiveBudget();

      if (active) {
        finalIncome += active.income - this.totalExpenses(active.id);
        this.db
          .prepare('UPDATE budgets SET archived = 1 WHERE id = ?')
          .run(active.id);
      }

      const finalTitle =
        title && title.trim() ? title.trim() : dateRange(startDate, endDate);
      const info = this.db
        .prepare(
          'INSERT INTO budgets (title, startDate, endDate, income, archived) ' +
            'VALUES (?, ?, ?, ?, 0)',
        )
        .run(finalTitle, startDate, endDate, finalIncome);
      return Number(info.lastInsertRowid);
    });
  }

  /** Edits an active period. Archived periods are read-only. */
  updateBudget(id, { title, startDate, endDate, income }) {
    const current = this.getBudget(id);
    if (!current) throw new AppError(404, 'Rekap tidak ditemukan.');
    if (current.archived) throw new AppError(409, 'Rekap arsip tidak bisa diubah.');

    this.db
      .prepare(
        'UPDATE budgets SET title = ?, startDate = ?, endDate = ?, income = ? ' +
          'WHERE id = ? AND archived = 0',
      )
      .run(title, startDate, endDate, income, id);
  }

  /** Adds a top-up income to an active period. */
  addIncome(id, amount) {
    this.db
      .prepare('UPDATE budgets SET income = income + ? WHERE id = ? AND archived = 0')
      .run(amount, id);
  }

  /** Expenses are removed by the foreign key cascade. */
  deleteBudget(id) {
    this.db.prepare('DELETE FROM budgets WHERE id = ?').run(id);
  }

  getExpenses(budgetId) {
    return this.db
      .prepare('SELECT * FROM expenses WHERE budgetId = ? ORDER BY date DESC, id DESC')
      .all(budgetId)
      .map((row) => ({
        id: Number(row.id),
        budgetId: Number(row.budgetId),
        name: row.name,
        amount: Number(row.amount),
        date: row.date,
      }));
  }

  createExpense({ budgetId, name, amount, date }) {
    const budget = this.getBudget(budgetId);
    if (!budget) throw new AppError(404, 'Rekap tidak ditemukan.');
    if (budget.archived) throw new AppError(409, 'Rekap arsip tidak bisa diubah.');

    const info = this.db
      .prepare('INSERT INTO expenses (budgetId, name, amount, date) VALUES (?, ?, ?, ?)')
      .run(budgetId, name, amount, date);
    return Number(info.lastInsertRowid);
  }

  deleteExpense(id) {
    const row = this.db
      .prepare('SELECT budgetId FROM expenses WHERE id = ?')
      .get(id);
    if (!row) return;

    const budget = this.getBudget(Number(row.budgetId));
    if (!budget) return;
    if (budget.archived) throw new AppError(409, 'Rekap arsip tidak bisa diubah.');

    this.db.prepare('DELETE FROM expenses WHERE id = ?').run(id);
  }

  /** Total spent per period, keyed by budget id. */
  getExpenseTotals() {
    const rows = this.db
      .prepare(
        'SELECT budgetId, COALESCE(SUM(amount), 0) AS total ' +
          'FROM expenses GROUP BY budgetId',
      )
      .all();
    const totals = {};
    for (const row of rows) {
      totals[Number(row.budgetId)] = Number(row.total);
    }
    return totals;
  }

  /** Everything the app stores, ready to be encoded as JSON. */
  exportData() {
    const budgets = this.db
      .prepare('SELECT * FROM budgets ORDER BY startDate ASC, id ASC')
      .all();
    const expenses = this.db
      .prepare('SELECT * FROM expenses ORDER BY date ASC, id ASC')
      .all();

    const expensesByBudget = new Map();
    for (const expense of expenses) {
      const budgetId = Number(expense.budgetId);
      if (!expensesByBudget.has(budgetId)) expensesByBudget.set(budgetId, []);
      expensesByBudget.get(budgetId).push({
        name: expense.name,
        amount: Number(expense.amount),
        date: expense.date,
      });
    }

    return {
      app: 'my_pocket',
      version: BACKUP_FORMAT_VERSION,
      exportedAt: new Date().toISOString(),
      budgets: budgets.map((budget) => ({
        title: budget.title,
        startDate: budget.startDate,
        endDate: budget.endDate,
        income: Number(budget.income),
        archived: Number(budget.archived),
        expenses: expensesByBudget.get(Number(budget.id)) ?? [],
      })),
    };
  }

  /** Reads a backup and reports which periods conflict, without writing. */
  inspectBackup(raw) {
    const budgets = parseBackup(raw);
    const conflicts = [];
    let newBudgets = 0;

    for (const budget of budgets) {
      const existing = this.findBudget(
        budget.title,
        budget.startDate,
        budget.endDate,
      );
      if (!existing) {
        newBudgets++;
        continue;
      }

      const localExpenses = this.db
        .prepare('SELECT name, amount, date FROM expenses WHERE budgetId = ?')
        .all(existing.id);

      conflicts.push({
        key: backupConflictKey(
          existing.title,
          existing.startDate,
          existing.endDate,
        ),
        title: existing.title,
        startDate: existing.startDate,
        endDate: existing.endDate,
        localIncome: Number(existing.income),
        backupIncome: budget.income,
        newExpenses: countMissingExpenses(localExpenses, budget.expenses),
      });
    }

    return {
      totalBudgets: budgets.length,
      newBudgets,
      conflicts,
    };
  }

  /**
   * Adds every period of a backup file. Periods that already exist (same title
   * and dates) are handled according to `strategy`.
   */
  importData(raw, { strategy = 'skip', useBackupIncomeFor = [] } = {}) {
    if (!CONFLICT_STRATEGIES.includes(strategy)) {
      throw new AppError(400, 'Strategi impor tidak dikenal.');
    }

    const budgets = parseBackup(raw);
    const keepFlags = this.getActiveBudget() === null;
    const incomeKeys = new Set(useBackupIncomeFor ?? []);
    let imported = 0;
    let skipped = 0;
    let merged = 0;
    let replaced = 0;
    let insertedExpenses = 0;

    this.transaction(() => {
      for (const budget of budgets) {
        const existing = this.findBudget(
          budget.title,
          budget.startDate,
          budget.endDate,
        );

        if (existing) {
          const existingId = Number(existing.id);

          if (strategy === 'skip') {
            skipped++;
            continue;
          }

          if (strategy === 'merge') {
            if (incomeKeys.has(budget.key)) {
              this.db
                .prepare('UPDATE budgets SET income = ? WHERE id = ?')
                .run(budget.income, existingId);
            }
            insertedExpenses += this.mergeExpenses(existingId, budget.expenses);
            merged++;
            continue;
          }

          // replace: keep the local row (and its archived state), swap content.
          this.db
            .prepare('UPDATE budgets SET income = ? WHERE id = ?')
            .run(budget.income, existingId);
          this.db
            .prepare('DELETE FROM expenses WHERE budgetId = ?')
            .run(existingId);
          for (const expense of budget.expenses) {
            this.insertExpense(existingId, expense);
            insertedExpenses++;
          }
          replaced++;
          continue;
        }

        const isArchived = !keepFlags || budget.archived === 1;
        const info = this.db
          .prepare(
            'INSERT INTO budgets (title, startDate, endDate, income, archived) ' +
              'VALUES (?, ?, ?, ?, ?)',
          )
          .run(
            budget.title,
            budget.startDate,
            budget.endDate,
            budget.income,
            isArchived ? 1 : 0,
          );
        const budgetId = Number(info.lastInsertRowid);
        for (const expense of budget.expenses) {
          this.insertExpense(budgetId, expense);
          insertedExpenses++;
        }
        imported++;
      }
    });

    return {
      imported,
      skipped,
      expenses: insertedExpenses,
      merged,
      replaced,
    };
  }

  findBudget(title, startDate, endDate) {
    return this.db
      .prepare(
        'SELECT * FROM budgets WHERE title = ? AND startDate = ? AND endDate = ? ' +
          'LIMIT 1',
      )
      .get(title, startDate, endDate);
  }

  mergeExpenses(budgetId, expenses) {
    const localRows = this.db
      .prepare('SELECT name, amount, date FROM expenses WHERE budgetId = ?')
      .all(budgetId);
    const remaining = localExpenseCounts(localRows);
    let inserted = 0;

    for (const expense of expenses) {
      const key = signature(expense.name, expense.amount, expense.date);
      const available = remaining.get(key) ?? 0;
      if (available > 0) {
        remaining.set(key, available - 1);
        continue;
      }
      this.insertExpense(budgetId, expense);
      inserted++;
    }
    return inserted;
  }

  insertExpense(budgetId, expense) {
    this.db
      .prepare('INSERT INTO expenses (budgetId, name, amount, date) VALUES (?, ?, ?, ?)')
      .run(budgetId, expense.name, expense.amount, expense.date);
  }

  totalExpenses(budgetId) {
    const row = this.db
      .prepare(
        'SELECT COALESCE(SUM(amount), 0) AS total FROM expenses WHERE budgetId = ?',
      )
      .get(budgetId);
    return Number(row.total);
  }
}

function asMap(value, label) {
  if (value && typeof value === 'object' && !Array.isArray(value)) return value;
  throw new AppError(400, `${label} pada file tidak valid.`);
}

function asText(value, label) {
  if (typeof value === 'string' && value.trim()) return value.trim();
  throw new AppError(400, `${label} pada file tidak valid.`);
}

/** Money is stored as whole Rupiah; fractional imports are rounded. */
function asInt(value, label) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.round(value);
  }
  throw new AppError(400, `${label} pada file tidak valid.`);
}

function asDate(value, label) {
  const parsed = parseIsoDate(value);
  if (parsed) return parsed;
  throw new AppError(400, `${label} pada file tidak valid.`);
}

function parseBackup(raw) {
  const data = asMap(raw, 'Isi file');
  const entries = data.budgets;
  if (!Array.isArray(entries)) {
    throw new AppError(400, 'File tidak berisi daftar rekap.');
  }

  const budgets = [];
  for (const entry of entries) {
    const item = asMap(entry, 'Rekap');
    const parsedExpenses = [];
    if (Array.isArray(item.expenses)) {
      for (const expenseEntry of item.expenses) {
        const expense = asMap(expenseEntry, 'Pengeluaran');
        parsedExpenses.push({
          name: asText(expense.name, 'Nama pengeluaran'),
          amount: asInt(expense.amount, 'Nominal pengeluaran'),
          date: asDate(expense.date, 'Tanggal pengeluaran'),
        });
      }
    }

    const title = asText(item.title, 'Nama rekap');
    const startDate = asDate(item.startDate, 'Tanggal mulai');
    const endDate = asDate(item.endDate, 'Tanggal selesai');
    budgets.push({
      title,
      startDate,
      endDate,
      income: asInt(item.income, 'Pemasukan'),
      archived: Number(item.archived) === 1 || item.archived === true ? 1 : 0,
      expenses: parsedExpenses,
      key: backupConflictKey(title, startDate, endDate),
    });
  }
  return budgets;
}
