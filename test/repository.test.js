import assert from 'node:assert/strict';
import { test } from 'node:test';

import { openDatabase } from '../src/db.js';
import { BudgetRepository } from '../src/repository.js';

function freshRepo() {
  return new BudgetRepository(openDatabase(':memory:'));
}

function seed(repo) {
  const id = repo.createBudget({
    title: 'Desember',
    startDate: '2026-12-01',
    endDate: '2026-12-31',
    income: 1_000_000,
  });
  repo.createExpense({
    budgetId: id,
    name: 'Sembako',
    amount: 250_000,
    date: '2026-12-02',
  });
  return id;
}

test('rekap baru membawa sisa uang dan mengarsipkan rekap lama', () => {
  const repo = freshRepo();
  const firstId = seed(repo);

  const secondId = repo.createBudget({
    title: 'Januari',
    startDate: '2027-01-01',
    endDate: '2027-01-31',
    income: 500_000,
  });

  const second = repo.getBudget(secondId);
  assert.equal(second.income, 1_250_000);
  assert.equal(second.archived, false);
  assert.equal(repo.getBudget(firstId).archived, true);

  assert.deepEqual(repo.getCarryOver(), {
    amount: 1_250_000,
    fromTitle: 'Januari',
  });
});

test('rekap arsip tidak bisa diubah atau menerima pengeluaran', () => {
  const repo = freshRepo();
  const firstId = seed(repo);
  repo.createBudget({
    title: 'Januari',
    startDate: '2027-01-01',
    endDate: '2027-01-31',
    income: 500_000,
  });

  assert.throws(
    () =>
      repo.updateBudget(firstId, {
        title: 'X',
        startDate: '2026-12-01',
        endDate: '2026-12-31',
        income: 1,
      }),
    /arsip/,
  );

  assert.throws(
    () =>
      repo.createExpense({
        budgetId: firstId,
        name: 'Kopi',
        amount: 10_000,
        date: '2026-12-03',
      }),
    /arsip/,
  );
});

test('CRUD pengeluaran dan total per rekap', () => {
  const repo = freshRepo();
  const id = seed(repo);

  const expenseId = repo.createExpense({
    budgetId: id,
    name: 'Transport',
    amount: 75_000,
    date: '2026-12-03',
  });

  assert.deepEqual(repo.getExpenseTotals(), { [id]: 325_000 });
  assert.equal(repo.getExpenses(id).length, 2);

  repo.deleteExpense(expenseId);
  assert.equal(repo.getExpenses(id).length, 1);
  assert.deepEqual(repo.getExpenseTotals(), { [id]: 250_000 });
});

test('ekspor lalu impor pada instalasi baru mempertahankan status aktif', () => {
  const source = freshRepo();
  seed(source);
  const backup = source.exportData();

  const target = freshRepo();
  const summary = target.importData(backup);

  assert.equal(summary.imported, 1);
  assert.equal(summary.expenses, 1);

  const budgets = target.getBudgets();
  assert.equal(budgets.length, 1);
  assert.equal(budgets[0].archived, false);
  assert.equal(budgets[0].income, 1_000_000);
  assert.equal(target.getExpenses(budgets[0].id)[0].name, 'Sembako');
});

test('bentrok: lewati, gabungkan, dan ganti', () => {
  const repo = freshRepo();
  seed(repo);

  const backup = repo.exportData();
  backup.budgets[0].income = 2_000_000;
  backup.budgets[0].expenses.push({
    name: 'Transport',
    amount: 50_000,
    date: '2026-12-05',
  });

  const preview = repo.inspectBackup(backup);
  assert.equal(preview.newBudgets, 0);
  assert.equal(preview.conflicts.length, 1);
  assert.equal(preview.conflicts[0].newExpenses, 1);

  const skipped = repo.importData(backup, { strategy: 'skip' });
  assert.equal(skipped.skipped, 1);
  assert.equal(repo.getBudget(repo.getActiveBudget().id).income, 1_000_000);

  const merged = repo.importData(backup, {
    strategy: 'merge',
    useBackupIncomeFor: [preview.conflicts[0].key],
  });
  assert.equal(merged.merged, 1);
  assert.equal(merged.expenses, 1);
  const activeId = repo.getActiveBudget().id;
  assert.equal(repo.getBudget(activeId).income, 2_000_000);
  assert.equal(repo.getExpenses(activeId).length, 2);

  const replaced = repo.importData(backup, { strategy: 'replace' });
  assert.equal(replaced.replaced, 1);
  const expenses = repo.getExpenses(activeId);
  assert.equal(expenses.length, 2);
  assert.equal(expenses.reduce((sum, expense) => sum + expense.amount, 0), 300_000);
});

test('file backup tidak valid ditolak dengan pesan jelas', () => {
  const repo = freshRepo();
  assert.throws(
    () => repo.inspectBackup({ budgets: 'bukan daftar' }),
    /File tidak berisi daftar rekap/,
  );
  assert.throws(
    () => repo.importData({ budgets: [{ title: '', income: 1 }] }),
    /Nama rekap/,
  );
});
