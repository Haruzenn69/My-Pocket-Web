import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';

import { openDatabase, defaultDatabaseFileName } from './src/db.js';
import { BudgetRepository } from './src/repository.js';
import { buildBudgetPdf } from './src/pdf.js';
import { AppError } from './src/errors.js';
import { dateRange, localIsoToday, parseIsoDate } from './src/dates.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;

const dataDir = process.env.MY_POCKET_DATA_DIR || path.join(__dirname, 'data');
const databasePath =
  process.env.MY_POCKET_DB || path.join(dataDir, defaultDatabaseFileName);

const db = openDatabase(databasePath);
const repository = new BudgetRepository(db);

const app = express();
app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));

function parseId(value, label = 'ID') {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(400, `${label} tidak valid.`);
  }
  return id;
}

function parseMoney(value, label) {
  const amount = Number(value);
  if (!Number.isFinite(amount) || Math.round(amount) <= 0) {
    throw new AppError(400, `${label} harus lebih dari 0.`);
  }
  return Math.round(amount);
}

function parseDate(value, label) {
  const date = parseIsoDate(value);
  if (!date) throw new AppError(400, `${label} tidak valid.`);
  return date;
}

function parseDateRange(body) {
  const startDate = parseDate(body.startDate, 'Tanggal mulai');
  const endDate = parseDate(body.endDate, 'Tanggal selesai');
  if (endDate < startDate) {
    throw new AppError(400, 'Tanggal selesai tidak boleh sebelum tanggal mulai.');
  }
  return { startDate, endDate };
}

function parseBudgetBody(body) {
  const { startDate, endDate } = parseDateRange(body ?? {});
  const income = parseMoney(body.income, 'Total pemasukan');
  const title =
    typeof body.title === 'string' && body.title.trim()
      ? body.title.trim()
      : dateRange(startDate, endDate);
  return { title, startDate, endDate, income };
}

function sanitizeFileName(input, fallback) {
  let name = String(input ?? '').trim();
  name = name.replace(/\.[^.]+$/, '');
  name = name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '-');
  name = name.replace(/\s+/g, ' ').trim();
  return name || fallback;
}

function attachment(res, fileName, contentType) {
  res.setHeader('Content-Type', contentType);
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="rekap.pdf"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
  );
}

app.get('/api/health', (req, res) => {
  res.json({ ok: true, app: 'my_pocket' });
});

app.get('/api/budgets', (req, res) => {
  res.json({
    budgets: repository.getBudgets(),
    totals: repository.getExpenseTotals(),
  });
});

app.get('/api/carry-over', (req, res) => {
  res.json({ carryOver: repository.getCarryOver() });
});

app.post('/api/budgets', (req, res) => {
  const data = parseBudgetBody(req.body);
  const id = repository.createBudget(data);
  res.status(201).json({ id });
});

app.get('/api/budgets/:id', (req, res) => {
  const id = parseId(req.params.id);
  const budget = repository.getBudget(id);
  if (!budget) throw new AppError(404, 'Rekap tidak ditemukan.');

  const expenses = repository.getExpenses(id);
  const totalExpense = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const remaining = budget.income - totalExpense;
  const remainingPercent =
    budget.income > 0 ? Math.min(1, Math.max(0, remaining / budget.income)) : 0;
  const highestExpense = expenses.length
    ? expenses.reduce((a, b) => (a.amount >= b.amount ? a : b))
    : null;

  res.json({
    budget,
    expenses,
    summary: {
      totalExpense,
      remaining,
      remainingPercent,
      isLow: remainingPercent <= 0.2,
      highestExpense,
    },
  });
});

app.put('/api/budgets/:id', (req, res) => {
  const id = parseId(req.params.id);
  repository.updateBudget(id, parseBudgetBody(req.body));
  res.json({ ok: true });
});

app.delete('/api/budgets/:id', (req, res) => {
  const id = parseId(req.params.id);
  repository.deleteBudget(id);
  res.json({ ok: true });
});

app.post('/api/budgets/:id/income', (req, res) => {
  const id = parseId(req.params.id);
  const budget = repository.getBudget(id);
  if (!budget) throw new AppError(404, 'Rekap tidak ditemukan.');
  if (budget.archived) throw new AppError(409, 'Rekap arsip tidak bisa diubah.');

  const amount = parseMoney(req.body?.amount, 'Nominal pemasukan');
  repository.addIncome(id, amount);
  res.json({ ok: true });
});

app.get('/api/budgets/:id/expenses', (req, res) => {
  const id = parseId(req.params.id);
  res.json({ expenses: repository.getExpenses(id) });
});

app.post('/api/budgets/:id/expenses', (req, res) => {
  const id = parseId(req.params.id);
  const body = req.body ?? {};
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!name) throw new AppError(400, 'Nama pengeluaran wajib diisi.');

  const amount = parseMoney(body.amount, 'Nominal pengeluaran');
  const date = parseDate(body.date, 'Tanggal pengeluaran');

  const expenseId = repository.createExpense({
    budgetId: id,
    name,
    amount,
    date,
  });
  res.status(201).json({ id: expenseId });
});

app.delete('/api/expenses/:id', (req, res) => {
  const id = parseId(req.params.id);
  repository.deleteExpense(id);
  res.json({ ok: true });
});

app.get('/api/backup', (req, res) => {
  const data = repository.exportData();
  const fileName = `rekap-mypocket-${localIsoToday()}.json`;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${fileName}"`,
  );
  res.send(JSON.stringify(data, null, 2));
});

app.post('/api/backup/inspect', (req, res) => {
  res.json(repository.inspectBackup(req.body?.data));
});

app.post('/api/backup/import', (req, res) => {
  const body = req.body ?? {};
  const summary = repository.importData(body.data, {
    strategy: body.strategy,
    useBackupIncomeFor: Array.isArray(body.useBackupIncomeFor)
      ? body.useBackupIncomeFor
      : [],
  });
  res.json(summary);
});

app.get('/api/budgets/:id/pdf', (req, res) => {
  const id = parseId(req.params.id);
  const budget = repository.getBudget(id);
  if (!budget) throw new AppError(404, 'Rekap tidak ditemukan.');

  const expenses = repository.getExpenses(id);
  const doc = buildBudgetPdf(budget, expenses);
  const fileName = sanitizeFileName(
    `rekap-${budget.title}-${localIsoToday()}`,
    'rekap-my-pocket',
  );

  attachment(res, `${fileName}.pdf`, 'application/pdf');
  doc.pipe(res);
  doc.end();
});

// Fallback: hand every non-API GET to the single-page app.
app.use((req, res, next) => {
  if (
    req.method === 'GET' &&
    !req.path.startsWith('/api/') &&
    !path.extname(req.path)
  ) {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
    return;
  }
  next();
});

app.use((req, res) => {
  res.status(404).json({ error: 'Alamat tidak ditemukan.' });
});

app.use((error, req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }
  const status = error instanceof AppError ? error.status : 500;
  const message =
    error instanceof AppError
      ? error.message
      : 'Terjadi kesalahan pada server.';
  if (!(error instanceof AppError)) console.error(error);
  res.status(status).json({ error: message });
});

app.listen(PORT, () => {
  console.log(`My Pocket Web berjalan di http://localhost:${PORT}`);
  console.log(`Database: ${databasePath}`);
});
