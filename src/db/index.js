/**
 * Подключение к базе данных. Поддерживаются два режима:
 *
 *  - PostgreSQL — если DATABASE_URL начинается с postgres:// (на Render).
 *    Диск Render временный и стирается при каждом деплое, поэтому данные
 *    хранятся в отдельной базе Render Postgres.
 *  - SQLite-файл storage/qrdine.db (встроенный node:sqlite) — по умолчанию,
 *    для локальной разработки.
 *
 * Код приложения пишет SQL один раз (с параметрами `?`), адаптер сам
 * переводит его в диалект Postgres. API асинхронный:
 *   const stmt = db.prepare('SELECT * FROM cafes WHERE id = ?');
 *   await stmt.get(id); await stmt.all(); await stmt.run(...)
 */
import { AsyncLocalStorage } from 'node:async_hooks';
import fs from 'node:fs';
import path from 'node:path';
import { config } from '#src/config/env.js';
import { runMigrations } from './migrate.js';

const { url } = config.database;
export const dialect = /^postgres(ql)?:\/\//.test(url) ? 'postgres' : 'sqlite';

/** Таблицы без числового id — для них INSERT не дополняется RETURNING id */
const NO_ID_TABLES = new Set(['sessions', 'schema_migrations']);

/** undefined и boolean драйверы не принимают — приводим заранее. */
const normalize = (args) =>
  args.map((value) => {
    if (value === undefined) return null;
    if (typeof value === 'boolean') return value ? 1 : 0;
    return value;
  });

/* ------------------------------------------------------------------ */
/*  Драйвер PostgreSQL                                                 */
/* ------------------------------------------------------------------ */
async function createPostgresDriver() {
  const { default: pg } = await import('pg');
  // COUNT/SUM возвращают bigint/numeric строками — превращаем в числа
  pg.types.setTypeParser(20, Number);
  pg.types.setTypeParser(1700, Number);

  // Внутренний адрес Render (dpg-xxx-a) — без SSL, внешний — с SSL
  const host = new URL(url).hostname;
  const ssl = host.includes('.') && host !== 'localhost' && host !== '127.0.0.1' ? { rejectUnauthorized: false } : false;
  const pool = new pg.Pool({ connectionString: url, ssl, max: 5 });
  pool.on('error', (error) => console.error('[db] ошибка соединения:', error.message));

  const txStorage = new AsyncLocalStorage();
  const executor = () => txStorage.getStore() ?? pool;

  /** `?` → `$1, $2…`; LIKE → ILIKE (как в SQLite, без учёта регистра); INSERT → RETURNING id */
  const translate = (sql) => {
    let index = 0;
    let out = sql.replace(/\?/g, () => `$${++index}`).replace(/\bLIKE\b/g, 'ILIKE');
    const insertInto = out.match(/^\s*INSERT\s+INTO\s+(\w+)/i)?.[1];
    if (insertInto && !NO_ID_TABLES.has(insertInto) && !/\bRETURNING\b/i.test(out)) out += ' RETURNING id';
    return out;
  };

  const query = (sql, args = []) => executor().query(translate(sql), normalize(args));

  async function transaction(fn) {
    if (txStorage.getStore()) return fn();
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const result = await txStorage.run(client, fn);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }

  return {
    async get(sql, args) { return (await query(sql, args)).rows[0]; },
    async all(sql, args) { return (await query(sql, args)).rows; },
    async run(sql, args) {
      const result = await query(sql, args);
      const id = result.rows?.[0]?.id;
      return { changes: result.rowCount, lastInsertRowid: typeof id === 'number' ? id : undefined };
    },
    exec: (sql) => executor().query(sql),
    transaction,
    async batch(statements) {
      await transaction(async () => {
        for (const { sql, args } of statements) await query(sql, args);
      });
    },
  };
}

/* ------------------------------------------------------------------ */
/*  Драйвер SQLite (локальный файл, встроенный node:sqlite)            */
/* ------------------------------------------------------------------ */
async function createSqliteDriver() {
  const { DatabaseSync } = await import('node:sqlite');
  const file = url.startsWith('file:') ? url.slice('file:'.length) : url;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const sqlite = new DatabaseSync(file);
  sqlite.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');

  const statements = new Map();
  const statement = (sql) => {
    if (!statements.has(sql)) statements.set(sql, sqlite.prepare(sql));
    return statements.get(sql);
  };
  /** BLOB из node:sqlite приходит как Uint8Array — отдаём Buffer */
  const fixRow = (row) => {
    if (!row) return row;
    for (const key of Object.keys(row)) if (row[key] instanceof Uint8Array) row[key] = Buffer.from(row[key]);
    return { ...row };
  };

  let inTransaction = false;
  async function transaction(fn) {
    if (inTransaction) return fn();
    inTransaction = true;
    sqlite.exec('BEGIN');
    try {
      const result = await fn();
      sqlite.exec('COMMIT');
      return result;
    } catch (error) {
      sqlite.exec('ROLLBACK');
      throw error;
    } finally {
      inTransaction = false;
    }
  }

  return {
    async get(sql, args) { return fixRow(statement(sql).get(...normalize(args))); },
    async all(sql, args) { return statement(sql).all(...normalize(args)).map(fixRow); },
    async run(sql, args) {
      const result = statement(sql).run(...normalize(args));
      return { changes: Number(result.changes), lastInsertRowid: Number(result.lastInsertRowid) };
    },
    async exec(sql) { sqlite.exec(sql); },
    transaction,
    batch: (list) => transaction(async () => {
      for (const { sql, args } of list) statement(sql).run(...normalize(args));
    }),
  };
}

/* ------------------------------------------------------------------ */

const driver = dialect === 'postgres' ? await createPostgresDriver() : await createSqliteDriver();

export const db = {
  prepare(sql) {
    return {
      get: (...args) => driver.get(sql, args),
      all: (...args) => driver.all(sql, args),
      run: (...args) => driver.run(sql, args),
    };
  },
  /** Несколько SQL-команд через «;» (миграции). */
  exec: (sql) => driver.exec(sql),
  /** Несколько запросов атомарно (всё или ничего): [{ sql, args }] */
  batch: (statements) => driver.batch(statements),
};

/**
 * Выполняет асинхронную функцию внутри транзакции.
 * Если функция бросит ошибку — все изменения будут откатены.
 */
export const transaction = (fn) => driver.transaction(fn);

/** Текущее время UTC в формате, в котором хранятся даты: 'YYYY-MM-DD HH:MM:SS' */
export const nowUtc = (date = new Date()) => date.toISOString().slice(0, 19).replace('T', ' ');

await runMigrations({ db, transaction, dialect });
