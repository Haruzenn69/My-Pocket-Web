import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

/** Kept from the original app so the schema stays compatible. */
export const defaultDatabaseFileName = 'my_pocket_stable.db';

/**
 * Opens (and creates when missing) the SQLite database. The schema mirrors the
 * Flutter app's v4 schema: money is stored as whole Rupiah integers and
 * expenses are deleted through the budgets foreign key cascade.
 */
export function openDatabase(filePath) {
  if (filePath !== ':memory:') {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
  }

  const db = new DatabaseSync(filePath);
  db.exec('PRAGMA foreign_keys = ON');
  db.exec(`
    CREATE TABLE IF NOT EXISTS budgets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      startDate TEXT NOT NULL,
      endDate TEXT NOT NULL,
      income INTEGER NOT NULL,
      archived INTEGER NOT NULL DEFAULT 0
    )
  `);
  db.exec(`
    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      budgetId INTEGER NOT NULL,
      name TEXT NOT NULL,
      amount INTEGER NOT NULL,
      date TEXT NOT NULL,
      FOREIGN KEY (budgetId) REFERENCES budgets (id) ON DELETE CASCADE
    )
  `);
  db.exec(
    'CREATE INDEX IF NOT EXISTS idx_expenses_budget_date ' +
      'ON expenses (budgetId, date)',
  );
  return db;
}
