import { getDB, initDB } from './db';
import bcrypt from 'bcrypt';

// 确保数据库表结构已初始化（只初始化一次）
let dbInitialized = false;
async function ensureDBInitialized() {
  if (!dbInitialized) {
    await initDB();
    dbInitialized = true;
  }
}

export async function createUser(username: string, password: string): Promise<void> {
  await ensureDBInitialized();
  const db = await getDB();
  const hash = await bcrypt.hash(password, 10);
  await db.run('INSERT INTO users (username, password) VALUES (?, ?)', username, hash);
}

export async function findUser(username: string) {
  await ensureDBInitialized();
  const db = await getDB();
  return db.get('SELECT * FROM users WHERE username = ?', username);
}

export async function validateUser(username: string, password: string) {
  await ensureDBInitialized();
  const user = await findUser(username);
  if (!user) return null;
  const valid = await bcrypt.compare(password, user.password);
  return valid ? user : null;
}

