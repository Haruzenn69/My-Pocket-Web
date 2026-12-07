import assert from 'node:assert/strict';
import { test } from 'node:test';

import { openDatabase } from '../src/db.js';
import { BudgetRepository } from '../src/repository.js';

async function freshRepo() {
  return new BudgetRepository(await openDatabase(':memory:'));
}

async function seed(repo) {
  const id = await repo.createBudget({
    title: 'Desember',
    startDate: '2026-12-01',
    endDate: '2026-12-31',
    income: 1_000_000,
  });
  await repo.createExpense({
    budgetId: id,
    name: 'Sembako',
    amount: 250_000,
    date: '2026-12-02',
  });
  return id;
}

test('rekap baru membawa sisa uang dan mengarsipkan rekap lama', async () => {
  const repo = await freshRepo();
  const firstId = await seed(repo);

  const secondId = await repo.createBudget({
    title: 'Januari',
    startDate: '2027-01-01',
    endDate: '2027-01-31',
    income: 500_000,
  });

  const second = await repo.getBudget(secondId);
  assert.equal(second.income, 1_250_000);
  assert.equal(second.archived, false);
  assert.equal((await repo.getBudget(firstId)).archived, true);

  assert.deepEqual(await repo.getCarryOver(), {
    amount: 1_250_000,
    fromTitle: 'Januari',
  });
});

test('rekap arsip tidak bisa diubah atau menerima pengeluaran', async () => {
  const repo = await freshRepo();
  const firstId = await seed(repo);
  await repo.createBudget({
    title: 'Januari',
    startDate: '2027-01-01',
    endDate: '2027-01-31',
    income: 500_000,
  });

  await assert.rejects(
    () =>
      repo.updateBudget(firstId, {
        title: 'X',
        startDate: '2026-12-01',
        endDate: '2026-12-31',
        income: 1,
      }),
    /arsip/,
  );

  await assert.rejects(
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

test('CRUD pengeluaran dan total per rekap', async () => {
  const repo = await freshRepo();
  const id = await seed(repo);

  const expenseId = await repo.createExpense({
    budgetId: id,
    name: 'Transport',
    amount: 75_000,
    date: '2026-12-03',
  });

  assert.deepEqual(await repo.getExpenseTotals(), { [id]: 325_000 });
  assert.equal((await repo.getExpenses(id)).length, 2);

  await repo.deleteExpense(expenseId);
  assert.equal((await repo.getExpenses(id)).length, 1);
  assert.deepEqual(await repo.getExpenseTotals(), { [id]: 250_000 });
});

test('ekspor lalu impor pada instalasi baru mempertahankan status aktif', async () => {
  const source = await freshRepo();
  await seed(source);
  const backup = await source.exportData();

  const target = await freshRepo();
  const summary = await target.importData(backup);

  assert.equal(summary.imported, 1);
  assert.equal(summary.expenses, 1);

  const budgets = await target.getBudgets();
  assert.equal(budgets.length, 1);
  assert.equal(budgets[0].archived, false);
  assert.equal(budgets[0].income, 1_000_000);
  assert.equal((await target.getExpenses(budgets[0].id))[0].name, 'Sembako');
});

test('bentrok: lewati, gabungkan, dan ganti', async () => {
  const repo = await freshRepo();
  await seed(repo);

  const backup = await repo.exportData();
  backup.budgets[0].income = 2_000_000;
  backup.budgets[0].expenses.push({
    name: 'Transport',
    amount: 50_000,
    date: '2026-12-05',
  });

  const preview = await repo.inspectBackup(backup);
  assert.equal(preview.newBudgets, 0);
  assert.equal(preview.conflicts.length, 1);
  assert.equal(preview.conflicts[0].newExpenses, 1);

  const skipped = await repo.importData(backup, { strategy: 'skip' });
  assert.equal(skipped.skipped, 1);
  assert.equal(
    (await repo.getBudget((await repo.getActiveBudget()).id)).income,
    1_000_000,
  );

  const merged = await repo.importData(backup, {
    strategy: 'merge',
    useBackupIncomeFor: [preview.conflicts[0].key],
  });
  assert.equal(merged.merged, 1);
  assert.equal(merged.expenses, 1);
  const activeId = (await repo.getActiveBudget()).id;
  assert.equal((await repo.getBudget(activeId)).income, 2_000_000);
  assert.equal((await repo.getExpenses(activeId)).length, 2);

  const replaced = await repo.importData(backup, { strategy: 'replace' });
  assert.equal(replaced.replaced, 1);
  const expenses = await repo.getExpenses(activeId);
  assert.equal(expenses.length, 2);
  assert.equal(expenses.reduce((sum, expense) => sum + expense.amount, 0), 300_000);
});

test('file backup tidak valid ditolak dengan pesan jelas', async () => {
  const repo = await freshRepo();
  await assert.rejects(
    () => repo.inspectBackup({ budgets: 'bukan daftar' }),
    /File tidak berisi daftar rekap/,
  );
  await assert.rejects(
    () => repo.importData({ budgets: [{ title: '', income: 1 }] }),
    /Nama rekap/,
  );
});
