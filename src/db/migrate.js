/**
 * Простейшая система миграций.
 *
 * Каждый файл в папке миграций (001_*.sql, 002_*.sql …) применяется ровно
 * один раз, по порядку. Применённые записываются в таблицу `schema_migrations`.
 * Чтобы изменить схему — добавьте новый файл, а старые не трогайте.
 *
 * У SQLite и PostgreSQL разный синтаксис схемы, поэтому папок две:
 *   migrations/     — SQLite (локальная разработка)
 *   migrations-pg/  — PostgreSQL (Render)
 * Новая миграция добавляется в обе.
 */
import fs from 'node:fs';
import path from 'node:path';

export async function runMigrations({ db, transaction, dialect }) {
  const dir = path.join(import.meta.dirname, dialect === 'postgres' ? 'migrations-pg' : 'migrations');

  await db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      name       TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const applied = new Set((await db.prepare('SELECT name FROM schema_migrations').all()).map((row) => row.name));
  const files = fs.readdirSync(dir).filter((file) => file.endsWith('.sql')).sort();

  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = fs.readFileSync(path.join(dir, file), 'utf8');
    try {
      await transaction(async () => {
        await db.exec(sql);
        await db.prepare('INSERT INTO schema_migrations (name) VALUES (?)').run(file);
      });
      console.log(`[db] миграция применена: ${file}`);
    } catch (error) {
      throw new Error(`Ошибка миграции ${file}: ${error.message}`);
    }
  }
}
