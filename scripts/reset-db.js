/**
 * Полностью пересоздаёт ЛОКАЛЬНУЮ базу данных и заполняет её демо-данными.
 * ВНИМАНИЕ: все заказы, пользователи и изменения меню будут удалены.
 * Базу Postgres (DATABASE_URL=postgres://…) этот скрипт не трогает.
 *
 * Запуск: npm run db:reset
 */
import fs from 'node:fs';
import { config } from '../src/config/env.js';

if (!config.database.url.startsWith('file:')) {
  console.error('[db] DATABASE_URL указывает на Postgres — сброс отменён.');
  process.exit(1);
}

const file = config.database.url.slice('file:'.length);
for (const suffix of ['', '-wal', '-shm']) {
  fs.rmSync(file + suffix, { force: true });
}
console.log('[db] старая база удалена');

// Импорт после удаления: при подключении применятся миграции к новой базе.
const { seedIfEmpty } = await import('../src/db/seed.js');
await seedIfEmpty();
console.log('[db] готово');
