/**
 * Точка входа: заполняет базу начальными данными (если пусто)
 * и запускает HTTP-сервер.
 */
import { config } from '#src/config/env.js';
import { seedIfEmpty } from '#src/db/seed.js';
import { importQazagymPhotos } from '#src/db/qazagym-photos.js';
import { createApp } from '#src/app.js';

if (config.isProd && config.database.url.startsWith('file:')) {
  console.warn(
    '\n  ⚠ DATABASE_URL не задан: база — локальный файл. На Render он стирается при каждом деплое!' +
    '\n    Задайте DATABASE_URL (Render Postgres → Internal Database URL), см. README.\n',
  );
}

await seedIfEmpty();

const app = createApp();
const server = app.listen(config.port, () => {
  console.log(`\n  QR DINE запущен: ${config.baseUrl}`);
  console.log(`  Админ-панель:    ${config.baseUrl}/admin\n`);

  // Фото блюд Qazagym с сайта ресторана — один раз, в фоне
  importQazagymPhotos().catch((error) => console.warn(`[photos] импорт отложен: ${error.message}`));
});

// Корректное завершение (Ctrl+C, остановка контейнера)
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
  });
}
