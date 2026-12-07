import assert from 'node:assert/strict';
import { test } from 'node:test';

import { buildBudgetPdf } from '../src/pdf.js';

function renderPdf(budget, expenses) {
  return new Promise((resolve, reject) => {
    const doc = buildBudgetPdf(budget, expenses);
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    doc.end();
  });
}

const budget = {
  title: 'Desember',
  startDate: '2026-12-01',
  endDate: '2026-12-31',
  income: 1_000_000,
};

test('laporan PDF dihasilkan dengan header PDF yang valid', async () => {
  const buffer = await renderPdf(budget, [
    { name: 'Sembako', amount: 250_000, date: '2026-12-02' },
    { name: 'Sembako', amount: 50_000, date: '2026-12-05' },
    { name: 'Transport', amount: 75_000, date: '2026-12-03' },
  ]);

  assert.equal(buffer.subarray(0, 5).toString(), '%PDF-');
  assert.ok(buffer.length > 1_000);
});

test('banyak pengeluaran tetap menghasilkan PDF tanpa error', async () => {
  const expenses = Array.from({ length: 90 }, (_, index) => ({
    name: `Belanja ${index + 1}`,
    amount: 10_000 + index,
    date: '2026-12-02',
  }));

  const buffer = await renderPdf(budget, expenses);
  assert.equal(buffer.subarray(0, 5).toString(), '%PDF-');
  const pageCount = (buffer.toString('latin1').match(/\/Type \/Page\b/g) ?? [])
    .length;
  assert.ok(pageCount >= 2, `expected multiple pages, got ${pageCount}`);
});
