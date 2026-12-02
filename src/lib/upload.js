/**
 * Загрузка изображений (фото блюд, обложки кафе).
 *
 * Файлы НЕ пишутся на диск: на Render диск временный и очищается при
 * каждом деплое. Картинка хранится в таблице `uploads` в базе данных
 * и раздаётся по адресу /uploads/<id> (см. serveUpload).
 */
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import multer from 'multer';
import { db } from '#src/db/index.js';

const ALLOWED_TYPES = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/avif': '.avif',
};

const multerSingle = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, done) => {
    if (ALLOWED_TYPES[file.mimetype]) return done(null, true);
    done(new multer.MulterError('LIMIT_UNEXPECTED_FILE', 'image'));
  },
}).single('image');

const sql = {
  insert: db.prepare('INSERT INTO uploads (id, mime, size, data) VALUES (?, ?, ?, ?)'),
  find: db.prepare('SELECT mime, data FROM uploads WHERE id = ?'),
  remove: db.prepare('DELETE FROM uploads WHERE id = ?'),
};

/**
 * Middleware: принимает один файл из поля формы `image` (до 5 МБ) в память.
 * Ошибку загрузки не превращает в 500, а кладёт в `req.uploadError`,
 * чтобы контроллер показал её рядом с полем формы.
 */
export function uploadImage(req, res, next) {
  multerSingle(req, res, (error) => {
    if (error) {
      req.uploadError =
        error.code === 'LIMIT_FILE_SIZE'
          ? 'Файл 5 МБ-тан аспауы керек'
          : 'Тек JPG, PNG, WEBP немесе AVIF суреттері қабылданады';
    }
    next();
  });
}

/**
 * Сохраняет загруженный файл в базу и возвращает его публичный URL.
 * Вызывать только после успешной валидации формы.
 */
export async function uploadedUrl(file) {
  if (!file) return null;
  const id = `${randomUUID()}${ALLOWED_TYPES[file.mimetype]}`;
  await sql.insert.run(id, file.mimetype, file.size, file.buffer);
  return `/uploads/${id}`;
}

/** Удаляет ранее загруженный файл (картинки из /img/ — встроенные, их не трогаем). */
export async function removeUpload(url) {
  if (!url?.startsWith('/uploads/')) return;
  await sql.remove.run(path.basename(url)).catch(() => {});
}

/** GET /uploads/:id — отдаёт картинку из базы. Имя случайное, поэтому кешируем надолго. */
export async function serveUpload(req, res, next) {
  const file = await sql.find.get(path.basename(req.params.id));
  if (!file) return next();
  res.set('Cache-Control', 'public, max-age=31536000, immutable');
  res.type(file.mime).send(file.data);
}
