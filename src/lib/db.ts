import sqlite3 from 'sqlite3';
import { open, Database } from 'sqlite';

export async function getDB(): Promise<Database> {
  return open({
    filename: './db.sqlite3',
    driver: sqlite3.Database
  });
}

/**
 * 初始化数据库表结构
 */
export async function initDB() {
  const db = await getDB();
  
  // 创建 users 表
  await db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL
    );
  `);

  // 创建 documents 表（包含 tags 字段）
  await db.exec(`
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

  // 为已存在的 documents 表增加 tags 字段（兼容旧版本）
  // SQLite 的 ALTER TABLE ADD COLUMN 如果列已存在会失败，所以用 try-catch
  try {
    await db.exec(`ALTER TABLE documents ADD COLUMN tags TEXT DEFAULT ''`);
  } catch (e: any) {
    // 如果列已存在（SQLITE_ERROR: duplicate column name），忽略错误
    // 其他错误也忽略，因为可能表还不存在
  }
}

