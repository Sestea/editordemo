import Database from 'better-sqlite3';
import path from 'path';

let db: Database.Database | null = null;

export function getDB(): Database.Database {
  if (!db) {
    const dbPath = path.join(process.cwd(), 'db.sqlite3');
    db = new Database(dbPath);
    // 启用 WAL 模式以提高并发性能
    db.pragma('journal_mode = WAL');
  }
  return db;
}

/**
 * 初始化数据库表结构
 */
export function initDB() {
  const db = getDB();
  
  // 创建 users 表
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL
    );
  `);

  // 创建 documents 表（包含 tags 字段）
  db.exec(`
    CREATE TABLE IF NOT EXISTS documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      content TEXT,
      tags TEXT DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
  `);

  // 创建 folders 表
  db.exec(`
    CREATE TABLE IF NOT EXISTS folders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
  `);

  // 为已存在的 documents 表增加 tags 字段（兼容旧版本）
  try {
    db.exec(`ALTER TABLE documents ADD COLUMN tags TEXT DEFAULT ''`);
  } catch (e: any) {
    // 如果列已存在，忽略错误
  }

  // 为已存在的 documents 表增加 folder_id 字段（兼容旧版本）
  try {
    db.exec(`ALTER TABLE documents ADD COLUMN folder_id INTEGER DEFAULT NULL`);
  } catch (e: any) {
    // 如果列已存在，忽略错误
  }
}

