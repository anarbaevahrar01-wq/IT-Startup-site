-- ============================================================
--  1. Загруженные картинки (фото блюд, обложки кафе) хранятся в базе,
--     а не на диске: на Render диск временный и стирается при деплое.
--     Раздаются по адресу /uploads/<id>.
--  2. Каскадное удаление через триггеры. PRAGMA foreign_keys действует только
--     на одно соединение, поэтому ON DELETE CASCADE / SET NULL из 001_init.sql
--     продублированы триггерами — они работают всегда.
--     (В PostgreSQL внешние ключи работают всегда — см. migrations-pg/.)
-- ============================================================

CREATE TABLE uploads (
  id         TEXT    PRIMARY KEY,               -- '<uuid>.jpg'
  mime       TEXT    NOT NULL,
  size       INTEGER NOT NULL,
  data       BLOB    NOT NULL,
  created_at TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TRIGGER trg_cafes_delete BEFORE DELETE ON cafes
BEGIN
  DELETE FROM order_items WHERE order_id IN (SELECT id FROM orders WHERE cafe_id = OLD.id);
  DELETE FROM orders        WHERE cafe_id = OLD.id;
  DELETE FROM menu_items    WHERE cafe_id = OLD.id;
  DELETE FROM categories    WHERE cafe_id = OLD.id;
  DELETE FROM dining_tables WHERE cafe_id = OLD.id;
END;

CREATE TRIGGER trg_categories_delete BEFORE DELETE ON categories
BEGIN
  UPDATE menu_items SET category_id = NULL WHERE category_id = OLD.id;
END;

CREATE TRIGGER trg_menu_items_delete BEFORE DELETE ON menu_items
BEGIN
  UPDATE order_items SET menu_item_id = NULL WHERE menu_item_id = OLD.id;
END;

CREATE TRIGGER trg_tables_delete BEFORE DELETE ON dining_tables
BEGIN
  UPDATE orders SET table_id = NULL WHERE table_id = OLD.id;
END;

CREATE TRIGGER trg_orders_delete BEFORE DELETE ON orders
BEGIN
  DELETE FROM order_items WHERE order_id = OLD.id;
END;

CREATE TRIGGER trg_users_delete BEFORE DELETE ON users
BEGIN
  UPDATE orders SET user_id = NULL WHERE user_id = OLD.id;
END;
