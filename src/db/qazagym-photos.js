/**
 * Одноразовый импорт настоящих фото блюд Qazagym с сайта ресторана.
 *
 * Запускается после старта сервера в фоне (не задерживает запуск):
 *  - скачивает qazagym.kz/photos.json (картинки в base64),
 *  - сохраняет их в таблицу uploads (как фото, загруженные в админке),
 *  - подставляет фото тем блюдам, у которых ещё стоит иллюстрация
 *    (фото, загруженные вручную в админке, не трогаются),
 *  - дописывает адрес, часы и телефон, если они пустые.
 * Если сайт ресторана недоступен — попробует снова при следующем запуске.
 * После успеха ставит отметку в schema_migrations и больше не запускается.
 */
import { createHash } from 'node:crypto';
import { db, transaction } from './index.js';
import { QAZAGYM, QAZAGYM_PHOTOS, QAZAGYM_PHOTOS_URL } from './data/qazagym.js';

const MARKER = 'seed:qazagym-photos';
const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

/** data:image/jpeg;base64,... или ссылка → { mime, data } */
async function loadImage(source, baseUrl) {
  const match = /^data:(image\/[\w.+-]+);base64,(.+)$/s.exec(source);
  if (match) return { mime: match[1], data: Buffer.from(match[2], 'base64') };
  const response = await fetch(new URL(source, baseUrl), { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return {
    mime: (response.headers.get('content-type') ?? 'image/jpeg').split(';')[0],
    data: Buffer.from(await response.arrayBuffer()),
  };
}

export async function importQazagymPhotos({ url = process.env.QAZAGYM_PHOTOS_URL || QAZAGYM_PHOTOS_URL } = {}) {
  const marker = await db.prepare('SELECT 1 FROM schema_migrations WHERE name = ?').get(MARKER);
  if (marker) return;

  const cafe = await db.prepare('SELECT id, cover_url, address, hours, phone FROM cafes WHERE slug = ?').get(QAZAGYM.slug);
  if (!cafe) {
    await db.prepare('INSERT INTO schema_migrations (name) VALUES (?)').run(MARKER);
    return;
  }

  const response = await fetch(url, { signal: AbortSignal.timeout(60_000) });
  if (!response.ok) throw new Error(`photos.json: HTTP ${response.status}`);
  const photos = await response.json();

  // Сначала скачиваем всё, потом пишем в базу одной транзакцией
  const byKey = new Map();
  for (const key of new Set(Object.values(QAZAGYM_PHOTOS))) {
    if (!photos[key]) continue;
    try {
      const image = await loadImage(photos[key], url);
      if (!EXT[image.mime] || image.data.length < 500) continue;
      const hash = createHash('sha1').update(key).digest('hex').slice(0, 16);
      byKey.set(key, { ...image, id: `qazagym-${hash}${EXT[image.mime]}` });
    } catch (error) {
      console.warn(`[photos] не удалось загрузить «${key}»: ${error.message}`);
    }
  }

  let updated = 0;
  await transaction(async () => {
    const insertUpload = db.prepare('INSERT INTO uploads (id, mime, size, data) VALUES (?, ?, ?, ?) ON CONFLICT (id) DO NOTHING');
    const setImage = db.prepare(`
      UPDATE menu_items SET image_url = ?
      WHERE cafe_id = ? AND name = ? AND (image_url IS NULL OR image_url LIKE '/img/menu/qazagym/%')`);

    for (const image of byKey.values()) await insertUpload.run(image.id, image.mime, image.data.length, image.data);
    for (const [name, key] of Object.entries(QAZAGYM_PHOTOS)) {
      const image = byKey.get(key);
      if (image) updated += (await setImage.run(`/uploads/${image.id}`, cafe.id, name)).changes;
    }

    // Обложка — фото фирменного блюда, если стоит иллюстрация; контакты — если пустые
    const coverImage = byKey.get('Мясное ассорти') ?? byKey.get('Qazagym');
    await db.prepare(`
      UPDATE cafes SET
        cover_url = CASE WHEN cover_url IS NULL OR cover_url LIKE '/img/menu/qazagym/%' THEN ? ELSE cover_url END,
        address = COALESCE(address, ?), hours = COALESCE(hours, ?), phone = COALESCE(phone, ?)
      WHERE id = ?`).run(
      coverImage ? `/uploads/${coverImage.id}` : cafe.cover_url,
      QAZAGYM.address, QAZAGYM.hours, QAZAGYM.phone, cafe.id,
    );
    await db.prepare('INSERT INTO schema_migrations (name) VALUES (?)').run(MARKER);
  });

  console.log(`[photos] Qazagym: загружено ${byKey.size} фото, обновлено ${updated} блюд`);
}
