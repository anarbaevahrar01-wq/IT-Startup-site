/**
 * Хранилище сессий express-session в таблице `sessions`.
 * Сессии переживают перезапуск и деплой сервера (в отличие от MemoryStore).
 */
import session from 'express-session';

const ONE_DAY = 24 * 60 * 60 * 1000;

/** Превращает промис в вызов колбэка express-session. */
const callbackify = (promise, callback) =>
  promise.then((value) => callback?.(null, value), (error) => callback?.(error));

export class SqliteSessionStore extends session.Store {
  /** @param {typeof import('#src/db/index.js').db} db */
  constructor(db) {
    super();
    this.statements = {
      get: db.prepare('SELECT data FROM sessions WHERE sid = ? AND expires_at > ?'),
      set: db.prepare(`
        INSERT INTO sessions (sid, data, expires_at) VALUES (?, ?, ?)
        ON CONFLICT (sid) DO UPDATE SET data = excluded.data, expires_at = excluded.expires_at`),
      touch: db.prepare('UPDATE sessions SET expires_at = ? WHERE sid = ?'),
      destroy: db.prepare('DELETE FROM sessions WHERE sid = ?'),
      prune: db.prepare('DELETE FROM sessions WHERE expires_at <= ?'),
    };

    // Раз в час удаляем просроченные сессии. unref() — таймер не держит процесс.
    setInterval(() => this.statements.prune.run(Date.now()).catch(() => {}), 60 * 60 * 1000).unref();
  }

  static expiresAt(sess) {
    const expires = sess?.cookie?.expires;
    return expires ? new Date(expires).getTime() : Date.now() + ONE_DAY;
  }

  get(sid, callback) {
    callbackify(
      this.statements.get.get(sid, Date.now()).then((row) => (row ? JSON.parse(row.data) : null)),
      callback,
    );
  }

  set(sid, sess, callback) {
    callbackify(
      this.statements.set.run(sid, JSON.stringify(sess), SqliteSessionStore.expiresAt(sess)).then(() => undefined),
      callback,
    );
  }

  touch(sid, sess, callback) {
    callbackify(
      this.statements.touch.run(SqliteSessionStore.expiresAt(sess), sid).then(() => undefined),
      callback,
    );
  }

  destroy(sid, callback) {
    callbackify(this.statements.destroy.run(sid).then(() => undefined), callback);
  }
}
