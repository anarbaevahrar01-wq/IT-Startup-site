-- ============================================================
--  QR DINE — схема для PostgreSQL (Render).
--  Совпадает с migrations/001–003 для SQLite.
--  Время хранится строкой UTC 'YYYY-MM-DD HH:MM:SS' (как в SQLite),
--  деньги — целые тенге.
-- ============================================================

CREATE TABLE users (
  id            SERIAL PRIMARY KEY,
  name          TEXT    NOT NULL,
  email         TEXT    NOT NULL UNIQUE,            -- приложение хранит email в нижнем регистре
  password_hash TEXT    NOT NULL,
  role          TEXT    NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  google_id     TEXT,
  avatar_url    TEXT,
  created_at    TEXT    NOT NULL DEFAULT to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
);
CREATE UNIQUE INDEX idx_users_google_id ON users (google_id) WHERE google_id IS NOT NULL;

CREATE TABLE cafes (
  id          SERIAL PRIMARY KEY,
  slug        TEXT    NOT NULL UNIQUE,
  name        TEXT    NOT NULL,
  tagline     TEXT,
  description TEXT,
  address     TEXT,
  hours       TEXT,
  phone       TEXT,
  instagram   TEXT,
  cover_url   TEXT,
  is_active   INTEGER NOT NULL DEFAULT 1,
  created_at  TEXT    NOT NULL DEFAULT to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
);

CREATE TABLE dining_tables (
  id      SERIAL PRIMARY KEY,
  cafe_id INTEGER NOT NULL REFERENCES cafes (id) ON DELETE CASCADE,
  number  INTEGER NOT NULL,
  label   TEXT,
  UNIQUE (cafe_id, number)
);

CREATE TABLE categories (
  id       SERIAL PRIMARY KEY,
  cafe_id  INTEGER NOT NULL REFERENCES cafes (id) ON DELETE CASCADE,
  name     TEXT    NOT NULL,
  position INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE menu_items (
  id           SERIAL PRIMARY KEY,
  cafe_id      INTEGER NOT NULL REFERENCES cafes (id) ON DELETE CASCADE,
  category_id  INTEGER REFERENCES categories (id) ON DELETE SET NULL,
  name         TEXT    NOT NULL,
  description  TEXT,
  price        INTEGER NOT NULL CHECK (price >= 0),
  image_url    TEXT,
  is_available INTEGER NOT NULL DEFAULT 1,
  position     INTEGER NOT NULL DEFAULT 0,
  created_at   TEXT    NOT NULL DEFAULT to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
);

CREATE TABLE orders (
  id            SERIAL PRIMARY KEY,
  code          TEXT    NOT NULL UNIQUE,
  cafe_id       INTEGER NOT NULL REFERENCES cafes (id) ON DELETE CASCADE,
  table_id      INTEGER REFERENCES dining_tables (id) ON DELETE SET NULL,
  user_id       INTEGER REFERENCES users (id) ON DELETE SET NULL,
  customer_name TEXT    NOT NULL,
  phone         TEXT,
  comment       TEXT,
  status        TEXT    NOT NULL DEFAULT 'new'
                CHECK (status IN ('new', 'preparing', 'ready', 'completed', 'cancelled')),
  total         INTEGER NOT NULL,
  created_at    TEXT    NOT NULL DEFAULT to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS'),
  updated_at    TEXT    NOT NULL DEFAULT to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
);

CREATE TABLE order_items (
  id           SERIAL PRIMARY KEY,
  order_id     INTEGER NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  menu_item_id INTEGER REFERENCES menu_items (id) ON DELETE SET NULL,
  name         TEXT    NOT NULL,
  price        INTEGER NOT NULL,
  quantity     INTEGER NOT NULL CHECK (quantity > 0)
);

CREATE TABLE applications (
  id           SERIAL PRIMARY KEY,
  cafe_name    TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  phone        TEXT NOT NULL,
  email        TEXT,
  message      TEXT,
  status       TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'in_progress', 'done')),
  created_at   TEXT NOT NULL DEFAULT to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
);

CREATE TABLE sessions (
  sid        TEXT   PRIMARY KEY,
  data       TEXT   NOT NULL,
  expires_at BIGINT NOT NULL                     -- unix-время в миллисекундах
);

-- Загруженные фото (блюда, обложки) — в базе, а не на временном диске Render
CREATE TABLE uploads (
  id         TEXT    PRIMARY KEY,
  mime       TEXT    NOT NULL,
  size       INTEGER NOT NULL,
  data       BYTEA   NOT NULL,
  created_at TEXT    NOT NULL DEFAULT to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
);

CREATE INDEX idx_menu_items_cafe ON menu_items (cafe_id, category_id);
CREATE INDEX idx_orders_cafe_status ON orders (cafe_id, status);
CREATE INDEX idx_orders_created ON orders (created_at);
CREATE INDEX idx_orders_user ON orders (user_id);
CREATE INDEX idx_order_items_order ON order_items (order_id);
CREATE INDEX idx_sessions_expires ON sessions (expires_at);
