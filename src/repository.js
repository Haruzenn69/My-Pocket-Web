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

  async all(sql, params = []) {
    return (await this.db.query(sql, params)).rows;
  }

  async one(sql, params = []) {
    return (await this.db.query(sql, params)).rows[0] ?? null;
  }

  async transaction(fn) {
    return this.db.transaction(fn);
  }

  /** Active periods first, then archived history, newest first inside each. */
  async getBudgets() {
    const rows = await this.all(
      'SELECT * FROM budgets ORDER BY archived ASC, id DESC',
    );
    return rows.map(mapBudget);
  }

  async getBudget(id) {
    const row = await this.one('SELECT * FROM budgets WHERE id = ?', [id]);
    return row ? mapBudget(row) : null;
  }

  /** The newest period that is still open for editing. */
  async getActiveBudget() {
    const row = await this.one(
      'SELECT * FROM budgets WHERE archived = 0 ORDER BY id DESC LIMIT 1',
    );
    return row ? mapBudget(row) : null;
  }

  /** The leftover money of the active period, or null when none exists. */
  async getCarryOver() {
    const budget = await this.getActiveBudget();
    if (!budget) return null;
    const spent = await this.totalExpenses(budget.id);
    return { amount: budget.income - spent, fromTitle: budget.title };
  }

  /**
   * Creates a period. If another period is still active, its leftover money is
   * added to the new income and the old period is archived.
   */
  async createBudget({ title, startDate, endDate, income }) {
    return this.transaction(async () => {
      let finalIncome = income;
      const active = await this.getActiveBudget();

      if (active) {
        finalIncome += active.income - (await this.totalExpenses(active.id));
        await this.db.query(
          'UPDATE budgets SET archived = 1 WHERE id = ?',
          [active.id],
        );
      }

      const finalTitle =
        title && title.trim() ? title.trim() : dateRange(startDate, endDate);
      const row = await this.one(
        'INSERT INTO budgets (title, "startDate", "endDate", income, archived) ' +
          'VALUES (?, ?, ?, ?, 0) RETURNING id',
        [finalTitle, startDate, endDate, finalIncome],
      );
      return Number(row.id);
    });
  }

  /** Edits an active period. Archived periods are read-only. */
  async updateBudget(id, { title, startDate, endDate, income }) {
    const current = await this.getBudget(id);
    if (!current) throw new AppError(404, 'Rekap tidak ditemukan.');
    if (current.archived) throw new AppError(409, 'Rekap arsip tidak bisa diubah.');

    await this.db.query(
      'UPDATE budgets SET title = ?, "startDate" = ?, "endDate" = ?, income = ? ' +
        'WHERE id = ? AND archived = 0',
      [title, startDate, endDate, income, id],
    );
  }

  /** Adds a top-up income to an active period. */
  async addIncome(id, amount) {
    await this.db.query(
      'UPDATE budgets SET income = income + ? WHERE id = ? AND archived = 0',
      [amount, id],
    );
  }

  /** Expenses are removed by the foreign key cascade. */
  async deleteBudget(id) {
    await this.db.query('DELETE FROM budgets WHERE id = ?', [id]);
  }

  async getExpenses(budgetId) {
    const rows = await this.all(
      'SELECT * FROM expenses WHERE "budgetId" = ? ORDER BY date DESC, id DESC',
      [budgetId],
    );
    return rows.map((row) => ({
      id: Number(row.id),
      budgetId: Number(row.budgetId),
      name: row.name,
      amount: Number(row.amount),
      date: row.date,
    }));
  }

  async createExpense({ budgetId, name, amount, date }) {
    const budget = await this.getBudget(budgetId);
    if (!budget) throw new AppError(404, 'Rekap tidak ditemukan.');
    if (budget.archived) throw new AppError(409, 'Rekap arsip tidak bisa diubah.');

    const row = await this.one(
      'INSERT INTO expenses ("budgetId", name, amount, date) ' +
        'VALUES (?, ?, ?, ?) RETURNING id',
      [budgetId, name, amount, date],
    );
    return Number(row.id);
  }

  async deleteExpense(id) {
    const row = await this.one(
      'SELECT "budgetId" FROM expenses WHERE id = ?',
      [id],
    );
    if (!row) return;

    const budget = await this.getBudget(Number(row.budgetId));
    if (!budget) return;
    if (budget.archived) throw new AppError(409, 'Rekap arsip tidak bisa diubah.');

    await this.db.query('DELETE FROM expenses WHERE id = ?', [id]);
  }

  /** Total spent per period, keyed by budget id. */
  async getExpenseTotals() {
    const rows = await this.all(
      'SELECT "budgetId", COALESCE(SUM(amount), 0) AS total ' +
        'FROM expenses GROUP BY "budgetId"',
    );
    const totals = {};
    for (const row of rows) {
      totals[Number(row.budgetId)] = Number(row.total);
    }
    return totals;
  }

  /** Everything the app stores, ready to be encoded as JSON. */
  async exportData() {
    const budgets = await this.all(
      'SELECT * FROM budgets ORDER BY "startDate" ASC, id ASC',
    );
    const expenses = await this.all(
      'SELECT * FROM expenses ORDER BY date ASC, id ASC',
    );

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
  async inspectBackup(raw) {
    const budgets = parseBackup(raw);
    const conflicts = [];
    let newBudgets = 0;

    for (const budget of budgets) {
      const existing = await this.findBudget(
        budget.title,
        budget.startDate,
        budget.endDate,
      );
      if (!existing) {
        newBudgets++;
        continue;
      }

      const localExpenses = await this.all(
        'SELECT name, amount, date FROM expenses WHERE "budgetId" = ?',
        [existing.id],
      );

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
  async importData(raw, { strategy = 'skip', useBackupIncomeFor = [] } = {}) {
    if (!CONFLICT_STRATEGIES.includes(strategy)) {
      throw new AppError(400, 'Strategi impor tidak dikenal.');
    }

    const budgets = parseBackup(raw);
    const keepFlags = (await this.getActiveBudget()) === null;
    const incomeKeys = new Set(useBackupIncomeFor ?? []);
    let imported = 0;
    let skipped = 0;
    let merged = 0;
    let replaced = 0;
    let insertedExpenses = 0;

    await this.transaction(async () => {
      for (const budget of budgets) {
        const existing = await this.findBudget(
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
              await this.db.query(
                'UPDATE budgets SET income = ? WHERE id = ?',
                [budget.income, existingId],
              );
            }
            insertedExpenses += await this.mergeExpenses(
              existingId,
              budget.expenses,
            );
            merged++;
            continue;
          }

          // replace: keep the local row (and its archived state), swap content.
          await this.db.query('UPDATE budgets SET income = ? WHERE id = ?', [
            budget.income,
            existingId,
          ]);
          await this.db.query(
            'DELETE FROM expenses WHERE "budgetId" = ?',
            [existingId],
          );
          for (const expense of budget.expenses) {
            await this.insertExpense(existingId, expense);
            insertedExpenses++;
          }
          replaced++;
          continue;
        }

        const isArchived = !keepFlags || budget.archived === 1;
        const row = await this.one(
          'INSERT INTO budgets (title, "startDate", "endDate", income, archived) ' +
            'VALUES (?, ?, ?, ?, ?) RETURNING id',
          [
            budget.title,
            budget.startDate,
            budget.endDate,
            budget.income,
            isArchived ? 1 : 0,
          ],
        );
        const budgetId = Number(row.id);
        for (const expense of budget.expenses) {
          await this.insertExpense(budgetId, expense);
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

  async findBudget(title, startDate, endDate) {
    return this.one(
      'SELECT * FROM budgets WHERE title = ? AND "startDate" = ? AND "endDate" = ? ' +
        'LIMIT 1',
      [title, startDate, endDate],
    );
  }

  async mergeExpenses(budgetId, expenses) {
    const localRows = await this.all(
      'SELECT name, amount, date FROM expenses WHERE "budgetId" = ?',
      [budgetId],
    );
    const remaining = localExpenseCounts(localRows);
    let inserted = 0;

    for (const expense of expenses) {
      const key = signature(expense.name, expense.amount, expense.date);
      const available = remaining.get(key) ?? 0;
      if (available > 0) {
        remaining.set(key, available - 1);
        continue;
      }
      await this.insertExpense(budgetId, expense);
      inserted++;
    }
    return inserted;
  }

  async insertExpense(budgetId, expense) {
    await this.db.query(
      'INSERT INTO expenses ("budgetId", name, amount, date) VALUES (?, ?, ?, ?)',
      [budgetId, expense.name, expense.amount, expense.date],
    );
  }

  async totalExpenses(budgetId) {
    const row = await this.one(
      'SELECT COALESCE(SUM(amount), 0) AS total FROM expenses WHERE "budgetId" = ?',
      [budgetId],
    );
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
