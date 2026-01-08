import { getDB, initDB } from './db';
import bcrypt from 'bcrypt';

export type User = {
  id: number;
  username: string;
  password: string;
};

// 确保数据库表结构已初始化（只初始化一次）
let dbInitialized = false;
function ensureDBInitialized() {
  if (!dbInitialized) {
    initDB();
    dbInitialized = true;
  }
}

export async function createUser(username: string, password: string): Promise<void> {
  ensureDBInitialized();
  const db = getDB();
  const hash = await bcrypt.hash(password, 10);
  db.prepare('INSERT INTO users (username, password) VALUES (?, ?)').run(username, hash);
}

export async function findUser(username: string): Promise<User | undefined> {
  ensureDBInitialized();
  const db = getDB();
  return db.prepare('SELECT * FROM users WHERE username = ?').get(username) as User | undefined;
}

export async function validateUser(username: string, password: string): Promise<User | null> {
  ensureDBInitialized();
  const user = await findUser(username);
  if (!user) return null;
  const valid = await bcrypt.compare(password, user.password);
  return valid ? user : null;
}

